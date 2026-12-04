import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { DatabaseSync } from "node:sqlite";
import { createApp } from "../server/app.js";
import { openAuth } from "../server/auth.js";
import { openDatabase } from "../server/db.js";
import { openDesigns, type OwnedDesigns } from "../server/designs.js";
import { defaultWatch } from "../shared/watch.js";
import { sessionSchema } from "../shared/auth.js";
import {
  closeServer,
  jsonHeaders,
  listen,
  readError,
  signIn,
  signUp,
} from "./helpers.js";

interface Stack {
  db: ReturnType<typeof openDatabase>;
  designs: OwnedDesigns;
}

function openStack(dbPath: string): Stack {
  const db = openDatabase({ filename: dbPath });
  return { db, designs: openDesigns({ db }) };
}

test("signup login logout and session lifecycle", async () => {
  const dir = mkdtempSync(join(tmpdir(), "watch-studio-auth-"));
  let stack: ReturnType<typeof openStack> | undefined;
  let server: Server | undefined;
  try {
    stack = openStack(join(dir, "studio.sqlite"));
    const live = await listen(
      createApp({ designs: stack.designs, auth: openAuth({ db: stack.db }) }),
    );
    server = live.server;
    const base = live.baseUrl;

    const signupResponse = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "  Ada Lovelace ",
        username: "  Ada_Builder ",
        password: "engine-room-9",
      }),
    });
    assert.equal(signupResponse.status, 201);
    const signupBody: unknown = await signupResponse.json();
    const { user } = sessionSchema.parse(signupBody);
    assert.ok(user !== null);
    assert.equal(user.name, "Ada Lovelace");
    assert.equal(user.username, "ada_builder");
    const setCookie = signupResponse.headers.get("set-cookie");
    assert.ok(setCookie !== null);
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Lax/);
    assert.match(setCookie, /Path=\//);
    const cookie = setCookie.split(";")[0];
    assert.ok(cookie !== undefined);

    const sessionResponse = await fetch(`${base}/api/auth/session`, {
      headers: { cookie },
    });
    assert.equal(sessionResponse.status, 200);
    const sessionBody: unknown = await sessionResponse.json();
    assert.deepEqual(sessionBody, { user });

    const anonymousSession = await fetch(`${base}/api/auth/session`);
    assert.equal(anonymousSession.status, 200);
    assert.deepEqual(await anonymousSession.json(), { user: null });

    const wrongPassword = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "ada_builder", password: "wrong-pass-1" }),
    });
    assert.equal(wrongPassword.status, 401);
    const wrongBody = await readError(wrongPassword);
    assert.ok(wrongBody.message.length > 0);
    assert.equal(wrongBody.issues.length, 0);

    const missingUser = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "no_such_user", password: "wrong-pass-1" }),
    });
    assert.equal(missingUser.status, 401);

    const login = await signIn(base, {
      username: "ada_builder",
      password: "engine-room-9",
    });
    assert.deepEqual(login.user, user);

    const logout = await fetch(`${base}/api/auth/logout`, {
      method: "POST",
      headers: { cookie },
    });
    assert.equal(logout.status, 204);

    const afterLogout = await fetch(`${base}/api/auth/session`, {
      headers: { cookie },
    });
    assert.deepEqual(await afterLogout.json(), { user: null });

    const logoutAgain = await fetch(`${base}/api/auth/logout`, {
      method: "POST",
      headers: { cookie },
    });
    assert.equal(logoutAgain.status, 204);

    const signedOutDesign = await fetch(`${base}/api/designs`);
    assert.equal(signedOutDesign.status, 401);
    await readError(signedOutDesign);
  } finally {
    if (server !== undefined) {
      await closeServer(server);
    }
    if (stack !== undefined) {
      stack.db.close();
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("rejects duplicate and invalid signups", async () => {
  const dir = mkdtempSync(join(tmpdir(), "watch-studio-dup-"));
  let stack: ReturnType<typeof openStack> | undefined;
  let server: Server | undefined;
  try {
    stack = openStack(join(dir, "studio.sqlite"));
    const live = await listen(
      createApp({ designs: stack.designs, auth: openAuth({ db: stack.db }) }),
    );
    server = live.server;
    const base = live.baseUrl;

    const first = await signUp(base, {
      name: "Night Hawk",
      username: "night_hawk",
      password: "moonlight-88",
    });
    assert.equal(first.user.username, "night_hawk");

    const duplicate = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Impostor",
        username: "NIGHT_HAWK",
        password: "moonlight-88",
      }),
    });
    assert.equal(duplicate.status, 409);
    const duplicateBody = await readError(duplicate);
    assert.ok(
      duplicateBody.issues.some((issue) => issue.path === "username"),
    );

    const shortUsername = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Ab", username: "ab", password: "moonlight-88" }),
    });
    assert.equal(shortUsername.status, 400);
    const shortUsernameBody = await readError(shortUsername);
    assert.ok(
      shortUsernameBody.issues.some((issue) => issue.path === "username"),
    );

    const badChars = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Bad",
        username: "bad name!",
        password: "moonlight-88",
      }),
    });
    assert.equal(badChars.status, 400);
    const badCharsBody = await readError(badChars);
    assert.ok(badCharsBody.issues.some((issue) => issue.path === "username"));

    const shortPassword = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Ab", username: "ok_name", password: "short" }),
    });
    assert.equal(shortPassword.status, 400);
    const shortPasswordBody = await readError(shortPassword);
    assert.ok(
      shortPasswordBody.issues.some((issue) => issue.path === "password"),
    );

    const extraField = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Ab",
        username: "ok_name",
        password: "moonlight-88",
        email: "leak@example.com",
      }),
    });
    assert.equal(extraField.status, 400);
    await readError(extraField);
  } finally {
    if (server !== undefined) {
      await closeServer(server);
    }
    if (stack !== undefined) {
      stack.db.close();
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sessions survive a database reopen", async () => {
  const dir = mkdtempSync(join(tmpdir(), "watch-studio-reopen-"));
  const dbPath = join(dir, "studio.sqlite");
  let stack: ReturnType<typeof openStack> | undefined;
  let server: Server | undefined;
  try {
    stack = openStack(dbPath);
    const first = await listen(
      createApp({ designs: stack.designs, auth: openAuth({ db: stack.db }) }),
    );
    server = first.server;
    const account = await signUp(first.baseUrl, {
      name: "Restart Fan",
      username: "restart_fan",
      password: "reboot-cycle-3",
    });

    await closeServer(server);
    server = undefined;
    stack.db.close();

    stack = openStack(dbPath);
    const second = await listen(
      createApp({ designs: stack.designs, auth: openAuth({ db: stack.db }) }),
    );
    server = second.server;

    const sessionResponse = await fetch(`${second.baseUrl}/api/auth/session`, {
      headers: { cookie: account.cookie },
    });
    assert.equal(sessionResponse.status, 200);
    assert.deepEqual(await sessionResponse.json(), { user: account.user });

    const login = await signIn(second.baseUrl, {
      username: "restart_fan",
      password: "reboot-cycle-3",
    });
    assert.deepEqual(login.user, account.user);
  } finally {
    if (server !== undefined) {
      await closeServer(server);
    }
    if (stack !== undefined) {
      stack.db.close();
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("passwords and session tokens are not stored in plaintext", async () => {
  const dir = mkdtempSync(join(tmpdir(), "watch-studio-plain-"));
  const dbPath = join(dir, "studio.sqlite");
  let stack: ReturnType<typeof openStack> | undefined;
  let server: Server | undefined;
  const password = "zephyr-skies-77";
  try {
    stack = openStack(dbPath);
    const live = await listen(
      createApp({ designs: stack.designs, auth: openAuth({ db: stack.db }) }),
    );
    server = live.server;
    const account = await signUp(live.baseUrl, {
      name: "Plain Text",
      username: "plain_user",
      password,
    });
    const token = account.cookie.slice("studio_session=".length);

    await closeServer(server);
    server = undefined;
    stack.db.close();
    stack = undefined;

    const files = readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name));
    assert.ok(files.length > 0);
    for (const file of files) {
      const raw = readFileSync(file, "utf8");
      assert.ok(!raw.includes(password), `password leaked into ${file}`);
      assert.ok(!raw.includes(token), `session token leaked into ${file}`);
    }

    const db = new DatabaseSync(dbPath, { readOnly: true });
    try {
      const users = db.prepare(`SELECT * FROM users`).all();
      assert.equal(users.length, 1);
      const stored = users[0];
      assert.ok(stored !== undefined);
      assert.equal(stored.username, "plain_user");
      assert.equal(stored.name, "Plain Text");
      assert.match(String(stored.password_hash), /^scrypt\$/);
      assert.ok(!String(stored.password_hash).includes(password));
    } finally {
      db.close();
    }
  } finally {
    if (server !== undefined) {
      await closeServer(server);
    }
    if (stack !== undefined) {
      stack.db.close();
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("accounts cannot see or touch each other's designs", async () => {
  const dir = mkdtempSync(join(tmpdir(), "watch-studio-iso-"));
  let stack: ReturnType<typeof openStack> | undefined;
  let server: Server | undefined;
  try {
    stack = openStack(join(dir, "studio.sqlite"));
    const live = await listen(
      createApp({ designs: stack.designs, auth: openAuth({ db: stack.db }) }),
    );
    server = live.server;
    const base = live.baseUrl;

    const alice = await signUp(base, {
      name: "Alice",
      username: "alice_craft",
      password: "alice-pass-123",
    });
    const bob = await signUp(base, {
      name: "Bob",
      username: "bob_maker",
      password: "bob-pass-1234",
    });

    const createAlice = await fetch(`${base}/api/designs`, {
      method: "POST",
      headers: jsonHeaders(alice.cookie),
      body: JSON.stringify({ name: "Alice Watch", config: defaultWatch() }),
    });
    assert.equal(createAlice.status, 201);
    const aliceDesign = await createAlice.json();

    const bobList = await fetch(`${base}/api/designs`, {
      headers: { cookie: bob.cookie },
    });
    assert.equal(bobList.status, 200);
    assert.deepEqual(await bobList.json(), []);

    const bobGet = await fetch(`${base}/api/designs/${aliceDesign.id}`, {
      headers: { cookie: bob.cookie },
    });
    assert.equal(bobGet.status, 404);
    await readError(bobGet);

    const bobPut = await fetch(`${base}/api/designs/${aliceDesign.id}`, {
      method: "PUT",
      headers: jsonHeaders(bob.cookie),
      body: JSON.stringify({ name: "Stolen", config: defaultWatch() }),
    });
    assert.equal(bobPut.status, 404);
    await readError(bobPut);

    const bobDelete = await fetch(`${base}/api/designs/${aliceDesign.id}`, {
      method: "DELETE",
      headers: { cookie: bob.cookie },
    });
    assert.equal(bobDelete.status, 204);

    const aliceStillOwns = await fetch(
      `${base}/api/designs/${aliceDesign.id}`,
      { headers: { cookie: alice.cookie } },
    );
    assert.equal(aliceStillOwns.status, 200);
    const aliceList = await fetch(`${base}/api/designs`, {
      headers: { cookie: alice.cookie },
    });
    assert.deepEqual(await aliceList.json(), [aliceDesign]);

    const createBob = await fetch(`${base}/api/designs`, {
      method: "POST",
      headers: jsonHeaders(bob.cookie),
      body: JSON.stringify({ name: "Bob Watch", config: defaultWatch() }),
    });
    assert.equal(createBob.status, 201);
    const bobDesign = await createBob.json();

    const bobListAfter = await fetch(`${base}/api/designs`, {
      headers: { cookie: bob.cookie },
    });
    assert.deepEqual(await bobListAfter.json(), [bobDesign]);

    const aliceUpdate = await fetch(`${base}/api/designs/${aliceDesign.id}`, {
      method: "PUT",
      headers: jsonHeaders(alice.cookie),
      body: JSON.stringify({
        name: "Alice Watch Mk2",
        config: defaultWatch(),
      }),
    });
    assert.equal(aliceUpdate.status, 200);

    const aliceDelete = await fetch(`${base}/api/designs/${aliceDesign.id}`, {
      method: "DELETE",
      headers: { cookie: alice.cookie },
    });
    assert.equal(aliceDelete.status, 204);

    const aliceListEmpty = await fetch(`${base}/api/designs`, {
      headers: { cookie: alice.cookie },
    });
    assert.deepEqual(await aliceListEmpty.json(), []);

    const bobListUntouched = await fetch(`${base}/api/designs`, {
      headers: { cookie: bob.cookie },
    });
    assert.deepEqual(await bobListUntouched.json(), [bobDesign]);
  } finally {
    if (server !== undefined) {
      await closeServer(server);
    }
    if (stack !== undefined) {
      stack.db.close();
    }
    rmSync(dir, { recursive: true, force: true });
  }
});

test("state-changing requests reject foreign origins and rate-limit logins", async () => {
  const dir = mkdtempSync(join(tmpdir(), "watch-studio-guard-"));
  let stack: ReturnType<typeof openStack> | undefined;
  let server: Server | undefined;
  try {
    stack = openStack(join(dir, "studio.sqlite"));
    const live = await listen(
      createApp({ designs: stack.designs, auth: openAuth({ db: stack.db }) }),
    );
    server = live.server;
    const base = live.baseUrl;

    const foreign = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
      },
      body: JSON.stringify({
        name: "Evil",
        username: "evil_user",
        password: "attack-one-9",
      }),
    });
    assert.equal(foreign.status, 403);
    await readError(foreign);

    const sameOrigin = await fetch(`${base}/api/auth/signup`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: base,
      },
      body: JSON.stringify({
        name: "Local",
        username: "local_user",
        password: "local-pass-99",
      }),
    });
    assert.equal(sameOrigin.status, 201);

    for (let attempt = 0; attempt < 30; attempt += 1) {
      const response = await fetch(`${base}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      assert.equal(response.status, 400, `attempt ${attempt}`);
    }
    const limited = await fetch(`${base}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(limited.status, 429);
    await readError(limited);
  } finally {
    if (server !== undefined) {
      await closeServer(server);
    }
    if (stack !== undefined) {
      stack.db.close();
    }
    rmSync(dir, { recursive: true, force: true });
  }
});
