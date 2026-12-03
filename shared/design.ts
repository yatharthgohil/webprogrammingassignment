import { z } from "zod";
import { watchConfigSchema } from "./watch.js";

const nameSchema = z.string().trim().min(1).max(80);

export const designInputSchema = z.strictObject({
  name: nameSchema,
  config: watchConfigSchema,
});

export type DesignInput = z.infer<typeof designInputSchema>;

export const savedDesignSchema = designInputSchema.extend({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type SavedDesign = z.infer<typeof savedDesignSchema>;

export const designListSchema = z.array(savedDesignSchema);

export interface Designs {
  list(): Promise<SavedDesign[]>;
  get(id: string): Promise<SavedDesign>;
  create(input: DesignInput): Promise<SavedDesign>;
  update(id: string, input: DesignInput): Promise<SavedDesign>;
  remove(id: string): Promise<void>;
}

export interface ApiErrorInit {
  status: number;
  message: string;
  issues?: { path: string; message: string }[];
}

export class ApiError extends Error {
  readonly status: number;
  readonly issues?: { path: string; message: string }[];

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.name = "ApiError";
    this.status = init.status;
    this.issues = init.issues;
  }
}
