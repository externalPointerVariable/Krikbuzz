import { query } from "@/lib/db";
import { callLlm } from "@/lib/llm";
import {
  templateCommentary,
  validateCommentaryNumbers,
  type BallFact,
} from "@/lib/commentary";
import { publishMatchEvent } from "./bus";

export async function enrichBallCommentary(
  matchId: string,
  seq: number,
  ball: BallFact,
): Promise<string> {
  const prompt = `Ball facts: over ${ball.over_no}.${ball.ball_no}, ${ball.bowler} to ${ball.striker}, bat ${ball.runs_bat}, extras ${ball.extra_runs} (${ball.extra_type || "none"}), wicket ${ball.wicket_type || "none"}, score ${ball.score.runs}/${ball.score.wickets}.`;
  const aiLine = await callLlm(
    prompt,
    "Write one punchy cricket commentary sentence using ONLY the numbers provided.",
    1500,
  );
  const commentary =
    aiLine && validateCommentaryNumbers(aiLine, ball)
      ? aiLine
      : templateCommentary(ball);

  if (process.env.DATABASE_URL) {
    await query(
      "UPDATE balls SET commentary = $3 WHERE match_id = $1 AND seq = $2",
      [matchId, seq, commentary],
    ).catch(() => {});
  }
  publishMatchEvent({
    type: "commentary",
    matchId,
    seq,
    payload: { commentary },
  });
  return commentary;
}
