import { and, eq } from "drizzle-orm";
import { balls } from "@/db/schema";
import { getDb } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { callLlm } from "@/lib/llm";
import { validateCommentaryNumbers, type BallFact } from "@/lib/commentary";
import { publishMatchEvent } from "./bus";

export async function enrichBallCommentary(
  matchId: string,
  seq: number,
  ball: BallFact,
): Promise<void> {
  const prompt = `Ball facts: over ${ball.over_no}.${ball.ball_no}, ${ball.bowler} to ${ball.striker}, bat ${ball.runs_bat}, extras ${ball.extra_runs} (${ball.extra_type || "none"}), wicket ${ball.wicket_type || "none"}, score ${ball.score.runs}/${ball.score.wickets}.`;
  const aiLine = await callLlm(
    prompt,
    "Write one punchy cricket commentary sentence that names the players, using ONLY the numbers provided.",
    5000,
  );
  // The ball already carries a template line; only replace it with a grounded AI one.
  if (!aiLine || !validateCommentaryNumbers(aiLine, ball)) return;

  if (getServerEnv().DATABASE_URL) {
    await getDb()
      .update(balls)
      .set({ commentary: aiLine })
      .where(and(eq(balls.matchId, matchId), eq(balls.seq, seq)))
      .catch(() => {});
  }
  publishMatchEvent({ type: "commentary", matchId, seq, payload: { commentary: aiLine } });
}
