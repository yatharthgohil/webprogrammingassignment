import { z } from "zod";

const usernameSchema = z.string().trim().min(3).max(32).regex(/^[A-Za-z0-9_]+$/).toLowerCase();
export const signupSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  username: usernameSchema,
  password: z.string().min(8).max(128),
});
export const loginSchema = z.strictObject({ username: usernameSchema, password: z.string().min(1).max(128) });
export const userSchema = z.strictObject({ id: z.uuid(), name: z.string(), username: z.string() });
export const sessionSchema = z.strictObject({ user: userSchema.nullable() });
export type User = z.infer<typeof userSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
