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
  ApiError,
  designInputSchema,
  type DesignInput,
  type Designs,
} from "../shared/design.js";

export interface CreateAppOptions {
  designs: Designs;
  clientDir?: string;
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

const spaPaths = ["/", "/studio", "/designs", "/studio/:id"];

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

export function createApp({ designs, clientDir }: CreateAppOptions): Express {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "32kb" }));

  app.get("/api/designs", async (_request, response) => {
    response.json(await designs.list());
  });

  app.get("/api/designs/:id", async (request, response) => {
    response.json(await designs.get(parseId(request.params.id)));
  });

  app.post("/api/designs", async (request, response) => {
    const created = await designs.create(parseBody(request.body));
    response.status(201).json(created);
  });

  app.put("/api/designs/:id", async (request, response) => {
    const updated = await designs.update(
      parseId(request.params.id),
      parseBody(request.body),
    );
    response.status(200).json(updated);
  });

  app.delete("/api/designs/:id", async (request, response) => {
    await designs.remove(parseId(request.params.id));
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
