import {
  ApiError,
  designInputSchema,
  designListSchema,
  savedDesignSchema,
  type DesignInput,
  type Designs,
  type SavedDesign,
} from "../shared/design.js";

const BASE = "/api/designs";

function messageFrom(body: unknown, fallback: string): string {
  if (typeof body === "object" && body !== null && "message" in body) {
    const message = (body as { message: unknown }).message;
    if (typeof message === "string" && message.trim().length > 0) {
      return message;
    }
  }
  return fallback;
}

function issuesFrom(body: unknown): { path: string; message: string }[] | undefined {
  if (typeof body === "object" && body !== null && "issues" in body) {
    const issues = (body as { issues: unknown }).issues;
    if (Array.isArray(issues)) {
      const parsed = issues.filter(
        (issue): issue is { path: string; message: string } =>
          typeof issue === "object" &&
          issue !== null &&
          "path" in issue &&
          "message" in issue &&
          typeof (issue as { path: unknown }).path === "string" &&
          typeof (issue as { message: unknown }).message === "string",
      );
      if (parsed.length > 0) {
        return parsed;
      }
    }
  }
  return undefined;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (text.length === 0) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function call(
  path: string,
  init?: RequestInit,
): Promise<{ status: number; body: unknown }> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, init);
  } catch {
    throw new ApiError({
      status: 0,
      message:
        "Could not reach the design server. Check that the app server is running, then try again.",
    });
  }
  const body = await readBody(response);
  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      message: messageFrom(body, `The design server replied with status ${response.status}.`),
      issues: issuesFrom(body),
    });
  }
  return { status: response.status, body };
}

function parseOrFail<T>(
  schema: { safeParse(input: unknown): { success: true; data: T } | { success: false } },
  body: unknown,
  fallback: string,
): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError({ status: 500, message: fallback });
  }
  return result.data;
}

function toInput(input: DesignInput): DesignInput {
  const parsed = designInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiError({
      status: 400,
      message: "The design name or configuration is not valid.",
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }
  return parsed.data;
}

export const designs: Designs = {
  async list(): Promise<SavedDesign[]> {
    const { body } = await call("");
    return parseOrFail(
      designListSchema,
      body,
      "The design server returned an unexpected list.",
    );
  },

  async get(id: string): Promise<SavedDesign> {
    const { body } = await call(`/${encodeURIComponent(id)}`);
    return parseOrFail(
      savedDesignSchema,
      body,
      "The design server returned an unexpected design.",
    );
  },

  async create(input: DesignInput): Promise<SavedDesign> {
    const { status, body } = await call("", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toInput(input)),
    });
    if (status !== 201) {
      throw new ApiError({
        status,
        message: `Expected status 201 when creating a design, received ${status}.`,
      });
    }
    return parseOrFail(
      savedDesignSchema,
      body,
      "The design server returned an unexpected design after save.",
    );
  },

  async update(id: string, input: DesignInput): Promise<SavedDesign> {
    const { status, body } = await call(`/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(toInput(input)),
    });
    if (status !== 200) {
      throw new ApiError({
        status,
        message: `Expected status 200 when updating a design, received ${status}.`,
      });
    }
    return parseOrFail(
      savedDesignSchema,
      body,
      "The design server returned an unexpected design after update.",
    );
  },

  async remove(id: string): Promise<void> {
    const { status } = await call(`/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (status !== 204) {
      throw new ApiError({
        status,
        message: `Expected status 204 when deleting a design, received ${status}.`,
      });
    }
  },
};
