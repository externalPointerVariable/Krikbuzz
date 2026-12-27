import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/guards";
import { simulateSchema } from "@/lib/auth/schemas";
import { controlSimulation } from "@/server/sim-control";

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
  const updated = await controlSimulation(id, parsed.data.action);
  if (!updated) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  return NextResponse.json(
    { ok: true, matchId: id, action: parsed.data.action },
    { status: 200 },
  );
}
