import { z } from "zod";

export const signupSchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  name: z.string().trim().min(1).max(80),
  password: z.string().min(6).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const simulateSchema = z.object({
  action: z.enum(["start", "pause", "step", "reset"]),
});
