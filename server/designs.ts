import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import {
  ApiError,
  savedDesignSchema,
  type DesignInput,
  type SavedDesign,
} from "../shared/design.js";

export interface OpenDesignsOptions {
  db: DatabaseSync;
}

export interface OwnedDesigns {
  list(ownerId: string): Promise<SavedDesign[]>;
  get(ownerId: string, id: string): Promise<SavedDesign>;
  create(ownerId: string, input: DesignInput): Promise<SavedDesign>;
  update(
    ownerId: string,
    id: string,
    input: DesignInput,
  ): Promise<SavedDesign>;
  remove(ownerId: string, id: string): Promise<void>;
}

function parseConfig(raw: unknown): unknown {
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

function toSavedDesign(row: Record<string, unknown>): SavedDesign {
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

export function openDesigns({ db }: OpenDesignsOptions): OwnedDesigns {
  const columns = "id, name, config_json, created_at, updated_at";
  const selectById = db.prepare(
    `SELECT ${columns} FROM designs WHERE id = ? AND owner_id = ?`,
  );
  const selectAll = db.prepare(
    `SELECT ${columns} FROM designs WHERE owner_id = ?
     ORDER BY updated_at DESC, id ASC`,
  );
  const insertRow = db.prepare(
    `INSERT INTO designs (id, name, config_json, created_at, updated_at, owner_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  const updateRow = db.prepare(
    `UPDATE designs SET name = ?, config_json = ?, updated_at = ?
     WHERE id = ? AND owner_id = ?`,
  );
  const deleteRow = db.prepare(
    `DELETE FROM designs WHERE id = ? AND owner_id = ?`,
  );

  function readOne(ownerId: string, id: string): SavedDesign {
    const row = selectById.get(id, ownerId);
    if (row === undefined) {
      throw notFound();
    }
    return toSavedDesign(row);
  }

  return {
    async list(ownerId) {
      return selectAll.all(ownerId).map(toSavedDesign);
    },
    async get(ownerId, id) {
      return readOne(ownerId, id);
    },
    async create(ownerId, input) {
      const id = randomUUID();
      const now = new Date().toISOString();
      insertRow.run(
        id,
        input.name,
        JSON.stringify(input.config),
        now,
        now,
        ownerId,
      );
      return readOne(ownerId, id);
    },
    async update(ownerId, id, input) {
      const now = new Date().toISOString();
      const result = updateRow.run(
        input.name,
        JSON.stringify(input.config),
        now,
        id,
        ownerId,
      );
      if (result.changes === 0) {
        throw notFound();
      }
      return readOne(ownerId, id);
    },
    async remove(ownerId, id) {
      deleteRow.run(id, ownerId);
    },
  };
}
