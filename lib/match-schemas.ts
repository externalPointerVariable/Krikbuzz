import { z } from "zod";

// Shared by the forms and the API routes, so both reject the same input.
export const chatSchema = z.object({
  text: z.string().trim().min(1, { error: "Type a message first." }).max(280, { error: "Keep it to 280 characters." }),
});

export const askSchema = z.object({
  question: z.string().trim().min(2, { error: "Type a question first." }).max(200, { error: "Keep it to 200 characters." }),
});

export type ChatValues = z.infer<typeof chatSchema>;
export type AskValues = z.infer<typeof askSchema>;
