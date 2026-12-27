import { describe, expect, it } from "vitest";
import { loginSchema, signupSchema } from "@/lib/auth/schemas";
import { askSchema, chatSchema } from "@/lib/match-schemas";

const messages = (r: { success: boolean; error?: { issues: Array<{ message: string }> } }) => r.error?.issues.map((i) => i.message);

describe("form schemas", () => {
  it("explain what to fix in plain words", () => {
    expect(messages(signupSchema.safeParse({ email: "x", name: " ", password: "123" }))).toEqual([
      "Enter a valid email address.", "Enter your name.", "Use at least 6 characters.",
    ]);
    expect(messages(loginSchema.safeParse({ email: "a@b.co", password: "" }))).toEqual(["Enter your password."]);
    expect(messages(chatSchema.safeParse({ text: "   " }))).toEqual(["Type a message first."]);
    expect(messages(chatSchema.safeParse({ text: "x".repeat(281) }))).toEqual(["Keep it to 280 characters."]);
    expect(messages(askSchema.safeParse({ question: "" }))).toEqual(["Type a question first."]);
  });

  it("trim what they accept", () => {
    expect(chatSchema.parse({ text: "  hi " }).text).toBe("hi");
  });
});
