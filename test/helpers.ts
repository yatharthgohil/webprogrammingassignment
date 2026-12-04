import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { Express } from "express";
import { z } from "zod";
import { sessionSchema, type User, type SignupInput, type LoginInput } from "../shared/auth.js";

export const errorBodySchema = z.object({
  message: z.string(),
  issues: z.array(z.object({ path: z.string(), message: z.string() })),
});

export type ErrorBody = z.infer<typeof errorBodySchema>;

export async function listen(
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

export async function closeServer(server: Server): Promise<void> {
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

export async function readError(response: Response): Promise<ErrorBody> {
  const body: unknown = await response.json();
  const parsed = errorBodySchema.safeParse(body);
  if (!parsed.success) {
    throw new Error(`error body failed schema: ${JSON.stringify(body)}`);
  }
  return parsed.data;
}

function cookieFrom(response: Response): string {
  const setCookie = response.headers.get("set-cookie");
  assert.ok(setCookie !== null, "expected a set-cookie header");
  const [pair] = setCookie.split(";");
  assert.ok(pair !== undefined && pair.length > 0, "expected a cookie pair");
  return pair;
}

export interface Account {
  user: User;
  cookie: string;
}

export async function signUp(
  baseUrl: string,
  input: SignupInput,
): Promise<Account> {
  const response = await fetch(`${baseUrl}/api/auth/signup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  assert.equal(response.status, 201);
  const body: unknown = await response.json();
  const parsed = sessionSchema.safeParse(body);
  assert.ok(
    parsed.success && parsed.data.user !== null,
    `signup body failed schema: ${JSON.stringify(body)}`,
  );
  return { user: parsed.data.user, cookie: cookieFrom(response) };
}

export async function signIn(
  baseUrl: string,
  input: LoginInput,
): Promise<Account> {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  assert.equal(response.status, 200);
  const body: unknown = await response.json();
  const parsed = sessionSchema.safeParse(body);
  assert.ok(
    parsed.success && parsed.data.user !== null,
    `login body failed schema: ${JSON.stringify(body)}`,
  );
  return { user: parsed.data.user, cookie: cookieFrom(response) };
}

export function jsonHeaders(cookie?: string): Record<string, string> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (cookie !== undefined) {
    headers.cookie = cookie;
  }
  return headers;
}
