import { existsSync } from "node:fs";
import { join } from "node:path";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { z } from "zod";
import {
  readSessionCookie,
  sessionClearCookie,
  sessionSetCookie,
  type AuthStore,
} from "./auth.js";
import type { OwnedDesigns } from "./designs.js";
import {
  loginSchema,
  signupSchema,
  type LoginInput,
  type SignupInput,
  type User,
} from "../shared/auth.js";
import {
  ApiError,
  designInputSchema,
  type DesignInput,
} from "../shared/design.js";

export interface CreateAppOptions {
  designs: OwnedDesigns;
  auth: AuthStore;
  clientDir?: string;
  origin?: string;
}

interface ErrorBody {
  message: string;
  issues: { path: string; message: string }[];
}

interface BodyParserError extends Error {
  type: string;
  status: number;
}

const idSchema = z.uuid();

const spaPaths = ["/", "/studio", "/designs", "/studio/:id", "/login", "/signup", "/blog", "/blog/:slug"];

const STATE_CHANGING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function isBodyParserError(error: unknown): error is BodyParserError {
  if (!(error instanceof Error)) {
    return false;
  }
  if (!("type" in error) || typeof error.type !== "string") {
    return false;
  }
  if (!("status" in error) || typeof error.status !== "number") {
    return false;
  }
  return true;
}

function parseId(raw: string): string {
  const result = idSchema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new ApiError({
      status: 400,
      message: "Invalid design id.",
      issues: [
        { path: "id", message: issue?.message ?? "Must be a UUID." },
      ],
    });
  }
  return result.data;
}

function parseBody(body: unknown): DesignInput {
  const result = designInputSchema.safeParse(body);
  if (!result.success) {
    throw new ApiError({
      status: 400,
      message: "Invalid design.",
      issues: result.error.issues.map((issue) => ({
        path: issue.path.map(String).join(".") || "body",
        message: issue.message,
      })),
    });
  }
  return result.data;
}

function parseWith<T>(
  schema: { safeParse(input: unknown): { success: true; data: T } | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } } },
  body: unknown,
  message: string,
): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError({
      status: 400,
      message,
      issues: result.error.issues.map((issue) => ({
        path: issue.path.map(String).join(".") || "body",
        message: issue.message,
      })),
    });
  }
  return result.data;
}

function sendError(response: Response, status: number, message: string, issues: ErrorBody["issues"]): void {
  response.status(status).json({ message, issues } satisfies ErrorBody);
}

function notFound(response: Response): void {
  sendError(response, 404, "Not found.", []);
}

function sendBodyError(error: BodyParserError, response: Response): void {
  if (error.type === "entity.parse.failed") {
    sendError(response, 400, "Invalid JSON body.", [
      { path: "body", message: "Body must be valid JSON." },
    ]);
    return;
  }
  if (error.type === "entity.too.large") {
    sendError(response, 413, "Request body too large.", [
      { path: "body", message: "Body must be 32kb or smaller." },
    ]);
    return;
  }
  sendError(response, 400, "Invalid request body.", []);
}

function rateLimit(name: string, limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (request: Request, response: Response, next: NextFunction): void => {
    const now = Date.now();
    if (hits.size > 500) {
      for (const [key, entry] of hits) {
        if (entry.resetAt <= now) {
          hits.delete(key);
        }
      }
    }
    const key = `${name}:${request.ip ?? "unknown"}`;
    const entry = hits.get(key);
    if (entry === undefined || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    entry.count += 1;
    if (entry.count > limit) {
      sendError(response, 429, "Too many attempts. Wait a minute and try again.", []);
      return;
    }
    next();
  };
}

function originGuard(allowedOrigin: string | undefined) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (!STATE_CHANGING.has(request.method)) {
      next();
      return;
    }
    const origin = request.get("origin");
    if (origin === undefined) {
      next();
      return;
    }
    const expected =
      allowedOrigin ?? `${request.protocol}://${request.get("host") ?? ""}`;
    if (origin !== expected) {
      sendError(response, 403, "Request origin not allowed.", []);
      return;
    }
    next();
  };
}

async function requireUser(
  request: Request,
  auth: AuthStore,
): Promise<User> {
  const token = readSessionCookie(request.get("cookie"));
  const user = token === null ? null : await auth.userForToken(token);
  if (user === null) {
    throw new ApiError({
      status: 401,
      message: "Sign in to continue.",
      issues: [],
    });
  }
  return user;
}

export function createApp({
  designs,
  auth,
  clientDir,
  origin,
}: CreateAppOptions): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));
  app.use("/api", (_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });
  app.use("/api", originGuard(origin));

  app.get("/api/auth/session", async (request, response) => {
    const token = readSessionCookie(request.get("cookie"));
    const user = token === null ? null : await auth.userForToken(token);
    response.json({ user });
  });

  app.post(
    "/api/auth/signup",
    rateLimit("signup", 30, 60_000),
    async (request, response) => {
      const input: SignupInput = parseWith(
        signupSchema,
        request.body,
        "Invalid signup.",
      );
      const { user, token } = await auth.signup(input);
      response.set("Set-Cookie", sessionSetCookie(token));
      response.status(201).json({ user });
    },
  );

  app.post(
    "/api/auth/login",
    rateLimit("login", 30, 60_000),
    async (request, response) => {
      const input: LoginInput = parseWith(
        loginSchema,
        request.body,
        "Invalid login.",
      );
      const { user, token } = await auth.login(input);
      response.set("Set-Cookie", sessionSetCookie(token));
      response.status(200).json({ user });
    },
  );

  app.post("/api/auth/logout", async (request, response) => {
    const token = readSessionCookie(request.get("cookie"));
    if (token !== null) {
      await auth.destroySession(token);
    }
    response.set("Set-Cookie", sessionClearCookie());
    response.status(204).end();
  });

  app.get("/api/designs", async (request, response) => {
    const user = await requireUser(request, auth);
    response.json(await designs.list(user.id));
  });

  app.get("/api/designs/:id", async (request, response) => {
    const user = await requireUser(request, auth);
    response.json(await designs.get(user.id, parseId(request.params.id)));
  });

  app.post("/api/designs", async (request, response) => {
    const user = await requireUser(request, auth);
    const created = await designs.create(
      user.id,
      parseBody(request.body),
    );
    response.status(201).json(created);
  });

  app.put("/api/designs/:id", async (request, response) => {
    const user = await requireUser(request, auth);
    const updated = await designs.update(
      user.id,
      parseId(request.params.id),
      parseBody(request.body),
    );
    response.status(200).json(updated);
  });

  app.delete("/api/designs/:id", async (request, response) => {
    const user = await requireUser(request, auth);
    await designs.remove(user.id, parseId(request.params.id));
    response.status(204).end();
  });

  app.use("/api", (_request, response) => {
    notFound(response);
  });

  if (clientDir !== undefined) {
    const indexHtml = join(clientDir, "index.html");
    app.use(express.static(clientDir));
    app.get(spaPaths, (_request, response, next) => {
      if (!existsSync(indexHtml)) {
        next();
        return;
      }
      response.sendFile(indexHtml);
    });
  }

  app.use((_request, response) => {
    notFound(response);
  });

  app.use(
    (
      error: unknown,
      _request: Request,
      response: Response,
      _next: NextFunction,
    ) => {
      if (error instanceof ApiError) {
        sendError(
          response,
          error.status,
          error.message,
          error.issues ?? [],
        );
        return;
      }
      if (isBodyParserError(error)) {
        sendBodyError(error, response);
        return;
      }
      sendError(response, 500, "Internal server error.", []);
    },
  );

  return app;
}
