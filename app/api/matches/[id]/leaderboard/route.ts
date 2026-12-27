import { NextResponse } from "next/server";
import { getLeaderboard } from "@/server/prediction-repo";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const leaderboard = await getLeaderboard(id);
  return NextResponse.json({ leaderboard }, { status: 200 });
}
