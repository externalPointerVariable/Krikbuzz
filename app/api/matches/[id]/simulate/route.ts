import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { simulateSchema } from "@/lib/auth/schemas";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdmin(req);
  if (auth.error) return auth.error;

  let body: unknown = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = simulateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { id } = await context.params;
  return NextResponse.json(
    { ok: true, matchId: id, action: parsed.data.action },
    { status: 200 },
  );
}
