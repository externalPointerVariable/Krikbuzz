import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export interface BallFact {
  over_no: number;
  ball_no: number;
  striker: string;
  bowler: string;
  runs_bat: number;
  extra_runs: number;
  extra_type: string | null;
  wicket_type: string | null;
  score: { runs: number; wickets: number; legalBalls: number; runRate: number; target: number | null };
}

let cachedLines: Record<string, string> | null = null;

export function getSeededCommentary(
  scriptId: number,
  innings: number,
  deliveryIndex: number,
): string | null {
  if (!cachedLines) {
    const p = resolve(process.cwd(), "data/commentary.json");
    cachedLines = existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as Record<string, string>) : {};
  }
  return cachedLines[`${scriptId}:${innings}:${deliveryIndex}`] ?? null;
}

export function hasOnlyAllowedNumbers(line: string, allowed: Set<string>): boolean {
  const found = line.match(/\b\d+(?:\.\d+)?\b/g);
  return !found || found.every((num) => allowed.has(num));
}

export function validateCommentaryNumbers(line: string, ball: BallFact): boolean {
  const allowed = new Set<string>([
    String(ball.over_no),
    String(ball.ball_no),
    `${ball.over_no}.${ball.ball_no}`,
    String(ball.runs_bat),
    String(ball.extra_runs),
    String(ball.runs_bat + ball.extra_runs),
    String(ball.score.runs),
    String(ball.score.wickets),
    String(ball.score.runRate),
    ...(ball.score.target !== null ? [String(ball.score.target)] : []),
  ]);
  return hasOnlyAllowedNumbers(line, allowed);
}

export function templateCommentary(ball: BallFact): string {
  const total = ball.runs_bat + ball.extra_runs;
  if (ball.wicket_type) {
    return `OUT! ${ball.bowler} strikes (${ball.wicket_type}) to dismiss ${ball.striker}. Score ${ball.score.runs}/${ball.score.wickets}.`;
  }
  if (ball.extra_type === "wide") return `Wide ball from ${ball.bowler}, ${ball.extra_runs} extra added.`;
  if (ball.extra_type === "noball") return `No ball! ${ball.striker} takes ${total} off ${ball.bowler}.`;
  if (ball.runs_bat === 6) return `SIX! ${ball.striker} launches ${ball.bowler} over the ropes!`;
  if (ball.runs_bat === 4) return `FOUR! Crisp drive by ${ball.striker} off ${ball.bowler}.`;
  if (total === 0) return `Dot ball, tidy delivery from ${ball.bowler} to ${ball.striker}.`;
  return `${ball.striker} works ${ball.bowler} for ${total} run${total === 1 ? "" : "s"}.`;
}
