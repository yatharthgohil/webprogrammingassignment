import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import {
  type LoginInput,
  type SignupInput,
  userSchema,
  type User,
} from "../shared/auth.js";
import { ApiError } from "../shared/design.js";

function deriveKey(password: string, salt: Buffer, length: number, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, length, options, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

const SESSION_COOKIE = "studio_session";
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
const MAX_PASSWORD_BYTES = 1024;
const SCRYPT_COST = { N: 16384, r: 8, p: 1, keyLength: 64 };
const SCRYPT_MAXMEM = 64 * 1024 * 1024;

export interface AuthResult {
  user: User;
  token: string;
}

export interface AuthStore {
  signup(input: SignupInput): Promise<AuthResult>;
  login(input: LoginInput): Promise<AuthResult>;
  userForToken(token: string): Promise<User | null>;
  destroySession(token: string): Promise<void>;
}

export interface OpenAuthOptions {
  db: DatabaseSync;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function invalidLogin(): ApiError {
  return new ApiError({
    status: 401,
    message: "Username or password is incorrect.",
    issues: [],
  });
}

function isDuplicateUsername(error: unknown): boolean {
  return (
    error instanceof Error &&
    error.message.includes("UNIQUE constraint failed: users.username")
  );
}

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await deriveKey(password, salt, SCRYPT_COST.keyLength, {
    N: SCRYPT_COST.N,
    r: SCRYPT_COST.r,
    p: SCRYPT_COST.p,
    maxmem: SCRYPT_MAXMEM,
  });
  return [
    "scrypt",
    SCRYPT_COST.N,
    SCRYPT_COST.r,
    SCRYPT_COST.p,
    salt.toString("base64url"),
    derived.toString("base64url"),
  ].join("$");
}

async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") {
    return false;
  }
  const cost = Number(parts[1]);
  const blockCost = Number(parts[2]);
  const parallelCost = Number(parts[3]);
  if (
    !Number.isInteger(cost) ||
    !Number.isInteger(blockCost) ||
    !Number.isInteger(parallelCost)
  ) {
    return false;
  }
  const salt = Buffer.from(parts[4], "base64url");
  const expected = Buffer.from(parts[5], "base64url");
  if (salt.length === 0 || expected.length === 0) {
    return false;
  }
  const derived = await deriveKey(password, salt, expected.length, {
    N: cost,
    r: blockCost,
    p: parallelCost,
    maxmem: SCRYPT_MAXMEM,
  });
  return timingSafeEqual(derived, expected);
}

function toUser(row: Record<string, unknown>): User {
  const parsed = userSchema.safeParse({
    id: row.id,
    name: row.name,
    username: row.username,
  });
  if (!parsed.success) {
    throw new Error("Stored user failed validation.");
  }
  return parsed.data;
}

export function openAuth({ db }: OpenAuthOptions): AuthStore {
  const insertUser = db.prepare(
    `INSERT INTO users (id, name, username, password_hash, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const selectUserForLogin = db.prepare(
    `SELECT id, name, username, password_hash FROM users WHERE username = ?`,
  );
  const selectUserById = db.prepare(
    `SELECT id, name, username FROM users WHERE id = ?`,
  );
  const insertSession = db.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, created_at)
     VALUES (?, ?, ?, ?)`,
  );
  const selectSession = db.prepare(
    `SELECT user_id, expires_at FROM sessions WHERE token_hash = ?`,
  );
  const deleteSession = db.prepare(
    `DELETE FROM sessions WHERE token_hash = ?`,
  );

  async function createSession(userId: string): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    const now = Date.now();
    insertSession.run(
      hashToken(token),
      userId,
      new Date(now + SESSION_TTL_SECONDS * 1000).toISOString(),
      new Date(now).toISOString(),
    );
    return token;
  }

  return {
    async signup(input) {
      if (Buffer.byteLength(input.password, "utf8") > MAX_PASSWORD_BYTES) {
        throw new ApiError({
          status: 400,
          message: "Invalid signup.",
          issues: [
            { path: "password", message: "Password is too long." },
          ],
        });
      }
      const passwordHash = await hashPassword(input.password);
      const id = randomUUID();
      try {
        insertUser.run(
          id,
          input.name,
          input.username,
          passwordHash,
          new Date().toISOString(),
        );
      } catch (error) {
        if (isDuplicateUsername(error)) {
          throw new ApiError({
            status: 409,
            message: "That username is already taken.",
            issues: [
              { path: "username", message: "This username is already taken." },
            ],
          });
        }
        throw error;
      }
      return {
        user: { id, name: input.name, username: input.username },
        token: await createSession(id),
      };
    },

    async login(input) {
      const row = selectUserForLogin.get(input.username);
      if (row === undefined) {
        throw invalidLogin();
      }
      const valid = await verifyPassword(
        input.password,
        String(row.password_hash),
      );
      if (!valid) {
        throw invalidLogin();
      }
      const user = toUser(row);
      return { user, token: await createSession(user.id) };
    },

    async userForToken(token) {
      if (token.length === 0) {
        return null;
      }
      const tokenHash = hashToken(token);
      const session = selectSession.get(tokenHash);
      if (session === undefined) {
        return null;
      }
      if (Date.parse(String(session.expires_at)) <= Date.now()) {
        deleteSession.run(tokenHash);
        return null;
      }
      const row = selectUserById.get(String(session.user_id));
      if (row === undefined) {
        deleteSession.run(tokenHash);
        return null;
      }
      return toUser(row);
    },

    async destroySession(token) {
      if (token.length === 0) {
        return;
      }
      deleteSession.run(hashToken(token));
    },
  };
}

export function readSessionCookie(header: string | undefined): string | null {
  if (header === undefined) {
    return null;
  }
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) {
      continue;
    }
    if (part.slice(0, separator).trim() !== SESSION_COOKIE) {
      continue;
    }
    const value = part.slice(separator + 1).trim();
    return value.length > 0 ? value : null;
  }
  return null;
}

function cookieAttributes(maxAge: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function sessionSetCookie(token: string): string {
  return `${SESSION_COOKIE}=${token}; ${cookieAttributes(SESSION_TTL_SECONDS)}`;
}

export function sessionClearCookie(): string {
  return `${SESSION_COOKIE}=; ${cookieAttributes(0)}`;
}
