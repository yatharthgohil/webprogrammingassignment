import { sessionSchema, type LoginInput, type SignupInput, type User } from "../shared/auth.js";
import { ApiError } from "../shared/design.js";
import { z } from "zod";

const errorSchema = z.object({
  message: z.string(),
  issues: z.array(z.object({ path: z.string(), message: z.string() })).optional(),
});

async function request(path: string, input?: LoginInput | SignupInput): Promise<User | null> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      method: input === undefined ? "GET" : "POST",
      headers: input === undefined ? undefined : { "Content-Type": "application/json" },
      body: input === undefined ? undefined : JSON.stringify(input),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError({ status: 0, message: "Could not connect. Check your connection and try again." });
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = errorSchema.safeParse(body);
    throw new ApiError({
      status: response.status,
      message: error.success ? error.data.message : "Your account could not be reached. Please try again.",
      issues: error.success ? error.data.issues : undefined,
    });
  }
  const session = sessionSchema.safeParse(body);
  if (!session.success) {
    throw new ApiError({ status: 500, message: "The account server returned an unexpected response. Please try again." });
  }
  return session.data.user;
}

export const auth = {
  session: () => request("session"),
  async enter(mode: "login" | "signup", input: LoginInput | SignupInput): Promise<User> {
    const user = await request(mode, input);
    if (user === null) {
      throw new ApiError({ status: 500, message: "You could not be logged in. Please try again." });
    }
    return user;
  },
  async logout(): Promise<void> {
    let response: Response;
    try {
      response = await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    } catch {
      throw new Error("Could not log out. Check your connection and try again.");
    }
    if (response.status !== 204) {
      throw new Error("Could not log out. Please try again.");
    }
  },
};
