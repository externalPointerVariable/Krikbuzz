import { NextResponse } from "next/server";
import { verifyToken, type AuthUser } from "./jwt";

type GuardResult =
  | { user: AuthUser; error?: never }
  | { user?: never; error: NextResponse };

function extractBearer(req: Request): string | null {
  const header = req.headers.get("authorization") || "";
  if (!header.toLowerCase().startsWith("bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

export async function requireUser(req: Request): Promise<GuardResult> {
  const token = extractBearer(req);
  if (!token) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  const user = await verifyToken(token);
  if (!user) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { user };
}

export async function requireAdmin(req: Request): Promise<GuardResult> {
  const result = await requireUser(req);
  if (result.error) return result;
  if (result.user.role !== "admin") {
    return {
      error: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    };
  }
  return result;
}
