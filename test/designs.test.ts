import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import type { Express } from "express";
import { z } from "zod";
import { createApp } from "../server/app.js";
import { openDesigns, type DesignsStore } from "../server/designs.js";
import { savedDesignSchema, type SavedDesign } from "../shared/design.js";
import { defaultWatch, type WatchConfig } from "../shared/watch.js";

const errorBodySchema = z.object({
  message: z.string(),
  issues: z.array(z.object({ path: z.string(), message: z.string() })),
});

type ErrorBody = z.infer<typeof errorBodySchema>;

async function listen(
  app: Express,
): Promise<{ server: Server; baseUrl: string }> {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve, reject) => {
    server.once("listening", () => resolve());
    server.once("error", reject);
  });
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("expected a TCP port");
  }
  return { server, baseUrl: `http://127.0.0.1:${address.port}` };
}

async function closeServer(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error !== undefined) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
}

async function readDesign(response: Response): Promise<SavedDesign> {
  const body: unknown = await response.json();
  const parsed = savedDesignSchema.safeParse(body);
  if (!parsed.success) {
    throw new Error(
      `design body failed schema: ${JSON.stringify(parsed.error.issues)}`,
    );
  }
  return parsed.data;
}

async function readError(response: Response): Promise<ErrorBody> {
  const body: unknown = await response.json();
  const parsed = errorBodySchema.safeParse(body);
  if (!parsed.success) {
    throw new Error(`error body failed schema: ${JSON.stringify(body)}`);
  }
  return parsed.data;
}

test("design CRUD persists across a disk reopen", async () => {
  const dir = mkdtempSync(join(tmpdir(), "watch-studio-"));
  const dbPath = join(dir, "nested", "studio.sqlite");
  let designs: DesignsStore | undefined;
  let server: Server | undefined;
  try {
    designs = openDesigns({ filename: dbPath });
    const first = await listen(createApp({ designs }));
    server = first.server;

    const createResponse = await fetch(`${first.baseUrl}/api/designs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Field Tester", config: defaultWatch() }),
    });
    assert.equal(createResponse.status, 201);
    const created = await readDesign(createResponse);
    assert.equal(created.name, "Field Tester");

    const listResponse = await fetch(`${first.baseUrl}/api/designs`);
    assert.equal(listResponse.status, 200);
    assert.deepEqual(await listResponse.json(), [created]);

    const getResponse = await fetch(
      `${first.baseUrl}/api/designs/${created.id}`,
    );
    assert.equal(getResponse.status, 200);
    assert.deepEqual(await readDesign(getResponse), created);

    const nextConfig: WatchConfig = {
      ...defaultWatch(),
      strap: { style: "metal", color: "#8a8f98" },
    };
    const putResponse = await fetch(
      `${first.baseUrl}/api/designs/${created.id}`,
      {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Field Tester Mk2", config: nextConfig }),
      },
    );
    assert.equal(putResponse.status, 200);
    const updated = await readDesign(putResponse);
    assert.equal(updated.id, created.id);
    assert.equal(updated.name, "Field Tester Mk2");
    assert.equal(updated.config.strap.style, "metal");

    await closeServer(server);
    server = undefined;
    designs.close();
    designs = undefined;

    designs = openDesigns({ filename: dbPath });
    const second = await listen(createApp({ designs }));
    server = second.server;

    const reopenListResponse = await fetch(`${second.baseUrl}/api/designs`);
    assert.equal(reopenListResponse.status, 200);
    assert.deepEqual(await reopenListResponse.json(), [updated]);

    const deleteResponse = await fetch(
      `${second.baseUrl}/api/designs/${created.id}`,
      { method: "DELETE" },
    );
    assert.equal(deleteResponse.status, 204);

    const missingGet = await fetch(
      `${second.baseUrl}/api/designs/${created.id}`,
    );
    assert.equal(missingGet.status, 404);
    const missingBody = await readError(missingGet);
    assert.ok(missingBody.message.length > 0);

    const deleteAgain = await fetch(
      `${second.baseUrl}/api/designs/${created.id}`,
      { method: "DELETE" },
    );
    assert.equal(deleteAgain.status, 204);

    const emptyList = await fetch(`${second.baseUrl}/api/designs`);
    assert.equal(emptyList.status, 200);
    assert.deepEqual(await emptyList.json(), []);
  } finally {
    if (server !== undefined) {
      await closeServer(server);
    }
    if (designs !== undefined) {
      designs.close();
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects invalid input and serves only the client directory", async () => {
  const dir = mkdtempSync(join(tmpdir(), "watch-studio-web-"));
  const clientDir = join(dir, "client");
  mkdirSync(clientDir);
  writeFileSync(
    join(clientDir, "index.html"),
    "<!doctype html><title>Watch Studio</title>",
  );
  let designs: DesignsStore | undefined;
  let server: Server | undefined;
  try {
    designs = openDesigns({ filename: join(dir, "studio.sqlite") });
    const live = await listen(createApp({ designs, clientDir }));
    server = live.server;
    const base = live.baseUrl;

    const badName = await fetch(`${base}/api/designs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "   ", config: defaultWatch() }),
    });
    assert.equal(badName.status, 400);
    const badNameBody = await readError(badName);
    assert.ok(badNameBody.issues.some((issue) => issue.path === "name"));

    const extraField = await fetch(`${base}/api/designs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Extra",
        config: { ...defaultWatch(), colorway: "blue" },
      }),
    });
    assert.equal(extraField.status, 400);
    const extraFieldBody = await readError(extraField);
    assert.ok(
      extraFieldBody.issues.some((issue) => issue.path.startsWith("config")),
    );

    const malformed = await fetch(`${base}/api/designs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{not json",
    });
    assert.equal(malformed.status, 400);
    const malformedBody = await readError(malformed);
    assert.equal(malformedBody.issues[0]?.path, "body");

    const oversized = await fetch(`${base}/api/designs`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "x".repeat(40_000),
    });
    assert.equal(oversized.status, 413);
    await readError(oversized);

    const badId = await fetch(`${base}/api/designs/not-a-uuid`);
    assert.equal(badId.status, 400);
    const badIdBody = await readError(badId);
    assert.ok(badIdBody.issues.some((issue) => issue.path === "id"));

    const absentId = "00000000-0000-4000-8000-000000000000";
    const putAbsent = await fetch(`${base}/api/designs/${absentId}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Ghost", config: defaultWatch() }),
    });
    assert.equal(putAbsent.status, 404);
    await readError(putAbsent);

    const afterPutList = await fetch(`${base}/api/designs`);
    assert.equal(afterPutList.status, 200);
    assert.deepEqual(await afterPutList.json(), []);

    const unknownApi = await fetch(`${base}/api/nope`);
    assert.equal(unknownApi.status, 404);
    assert.match(unknownApi.headers.get("content-type") ?? "", /application\/json/);
    await readError(unknownApi);

    const spaRoot = await fetch(`${base}/`);
    assert.equal(spaRoot.status, 200);
    assert.match(await spaRoot.text(), /Watch Studio/);

    const spaStudio = await fetch(`${base}/studio`);
    assert.equal(spaStudio.status, 200);

    const spaDesigns = await fetch(`${base}/designs`);
    assert.equal(spaDesigns.status, 200);

    const spaDetail = await fetch(`${base}/studio/${absentId}`);
    assert.equal(spaDetail.status, 200);

    for (const privatePath of [
      "/package.json",
      "/server/main.ts",
      "/data/studio.sqlite",
      "/.git/config",
    ]) {
      const denied = await fetch(`${base}${privatePath}`);
      assert.equal(denied.status, 404, privatePath);
    }
  } finally {
    if (server !== undefined) {
      await closeServer(server);
    }
    if (designs !== undefined) {
      designs.close();
    }
    rmSync(dir, { recursive: true, force: true });
  }
});
