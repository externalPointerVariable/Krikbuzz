import { NextResponse } from "next/server";
import { getLatestSummary } from "@/server/summary-repo";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const summary = await getLatestSummary(id);
  return NextResponse.json({ summary }, { status: 200 });
}
