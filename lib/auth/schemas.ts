import { z } from "zod";

export const signupSchema = z.object({
  email: z.string().trim().email({ error: "Enter a valid email address." }).transform((v) => v.toLowerCase()),
  name: z.string().trim().min(1, { error: "Enter your name." }).max(80, { error: "Keep your name to 80 characters." }),
  password: z.string().min(6, { error: "Use at least 6 characters." }).max(128, { error: "Keep your password to 128 characters." }),
});

export const loginSchema = z.object({
  email: z.string().trim().email({ error: "Enter a valid email address." }).transform((v) => v.toLowerCase()),
  password: z.string().min(1, { error: "Enter your password." }).max(128, { error: "Keep your password to 128 characters." }),
});

export const simulateSchema = z.object({
  action: z.enum(["start", "pause", "step", "reset"]),
});
