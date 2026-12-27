import { NextResponse } from "next/server";
import { signToken } from "@/lib/auth/jwt";
import { hashPassword } from "@/lib/auth/password";
import { signupSchema } from "@/lib/auth/schemas";
import { createFanUser } from "@/lib/auth/users";
import { pgErrorCode } from "@/lib/pg-error";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const passwordHash = await hashPassword(parsed.data.password);
  try {
    const user = await createFanUser({
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash,
    });
    const token = await signToken(user);
    return NextResponse.json({ token, user }, { status: 201 });
  } catch (err: unknown) {
    if (pgErrorCode(err) === "23505") {
      return NextResponse.json(
        { error: "Email already registered" },
        { status: 409 },
      );
    }
    throw err;
  }
}
