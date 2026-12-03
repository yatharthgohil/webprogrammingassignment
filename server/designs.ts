import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync, type SQLOutputValue } from "node:sqlite";
import {
  ApiError,
  savedDesignSchema,
  type Designs,
  type SavedDesign,
} from "../shared/design.js";

export interface OpenDesignsOptions {
  filename: string;
}

export type DesignsStore = Designs & { close(): void };

function parseConfig(raw: SQLOutputValue): unknown {
  if (typeof raw !== "string") {
    return undefined;
  }
  try {
    const value: unknown = JSON.parse(raw);
    return value;
  } catch {
    return undefined;
  }
}

function toSavedDesign(row: Record<string, SQLOutputValue>): SavedDesign {
  const parsed = savedDesignSchema.safeParse({
    id: row.id,
    name: row.name,
    config: parseConfig(row.config_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
  if (!parsed.success) {
    throw new Error("Stored design failed validation.");
  }
  return parsed.data;
}

function notFound(): ApiError {
  return new ApiError({ status: 404, message: "Design not found." });
}

export function openDesigns({ filename }: OpenDesignsOptions): DesignsStore {
  mkdirSync(dirname(filename), { recursive: true });
  const db = new DatabaseSync(filename, { timeout: 5000 });
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS designs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      config_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      owner_id TEXT
    );
  `);

  const columns = "id, name, config_json, created_at, updated_at";
  const selectById = db.prepare(
    `SELECT ${columns} FROM designs WHERE id = ?`,
  );
  const selectAll = db.prepare(
    `SELECT ${columns} FROM designs ORDER BY updated_at DESC, id ASC`,
  );
  const insertRow = db.prepare(
    `INSERT INTO designs (id, name, config_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)`,
  );
  const updateRow = db.prepare(
    `UPDATE designs SET name = ?, config_json = ?, updated_at = ? WHERE id = ?`,
  );
  const deleteRow = db.prepare(`DELETE FROM designs WHERE id = ?`);

  function readOne(id: string): SavedDesign {
    const row = selectById.get(id);
    if (row === undefined) {
      throw notFound();
    }
    return toSavedDesign(row);
  }

  return {
    async list() {
      return selectAll.all().map(toSavedDesign);
    },
    async get(id) {
      return readOne(id);
    },
    async create(input) {
      const id = randomUUID();
      const now = new Date().toISOString();
      insertRow.run(id, input.name, JSON.stringify(input.config), now, now);
      return readOne(id);
    },
    async update(id, input) {
      const now = new Date().toISOString();
      const result = updateRow.run(
        input.name,
        JSON.stringify(input.config),
        now,
        id,
      );
      if (result.changes === 0) {
        throw notFound();
      }
      return readOne(id);
    },
    async remove(id) {
      deleteRow.run(id);
    },
    close() {
      db.close();
    },
  };
}
