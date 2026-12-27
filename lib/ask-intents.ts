import { MATCH_SCRIPTS } from "./cricket/rosters";
import { callLlm } from "./llm";

export const ASK_REFUSAL = "I can't answer that from this match's data.";

export type AskIntent =
  | "score"
  | "run_rate"
  | "target"
  | "top_scorer"
  | "batter"
  | "bowler_figures"
  | "last_over"
  | "wickets"
  | "unknown";

const VALID_INTENTS = new Set<AskIntent>([
  "score", "run_rate", "target", "top_scorer",
  "batter", "bowler_figures", "last_over", "wickets", "unknown",
]);

const FULL_NAMES = Object.values(MATCH_SCRIPTS).flatMap((s) => s.teams.flatMap((t) => t.batters));
const PLAYERS = [...FULL_NAMES, ...FULL_NAMES.map((n) => n.split(" ").at(-1)!)];

export function keywordRoute(question: string): { intent: AskIntent; entity?: string } {
  const q = question.toLowerCase();
  if (/(who will win|last year|next match|ipl|career|history|weather)/.test(q)) {
    return { intent: "unknown" };
  }
  if (q.includes("run rate") || /\brr\b/.test(q)) return { intent: "run_rate" };
  if (q.includes("target") || q.includes("need")) return { intent: "target" };
  if (/top scorer|highest|most runs/.test(q)) return { intent: "top_scorer" };
  if (q.includes("last over") || q.includes("previous over")) return { intent: "last_over" };
  // Players in the squads by full name or surname; any other full name is kept so its query finds nothing and refuses.
  const named = PLAYERS.find((n) => new RegExp(`\\b${n}\\b`, "i").test(question)) ?? question.match(/\b[A-Z][a-z]+(?: [A-Z][a-z]+)+/)?.[0];
  if (/bowler|figures/.test(q) || (named && q.includes("wicket"))) return { intent: "bowler_figures", entity: named };
  if (q.includes("wicket")) return { intent: "wickets" };
  if (named || q.includes("batter")) return { intent: "batter", entity: named };
  if (q.includes("score")) return { intent: "score" };
  return { intent: "unknown" };
}

export async function classifyAskIntent(
  question: string,
): Promise<{ intent: AskIntent; entity?: string }> {
  const sys = `Return ONLY JSON {"intent":"score|run_rate|target|top_scorer|batter|bowler_figures|last_over|wickets|unknown","entity":"optional player name"}. Use unknown for predictions or non-match history.`;
  const raw = await callLlm(question, sys, 1500);
  if (raw) {
    try {
      const m = raw.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(m ? m[0] : raw) as { intent?: string; entity?: string };
      if (parsed.intent && VALID_INTENTS.has(parsed.intent as AskIntent)) {
        return { intent: parsed.intent as AskIntent, entity: parsed.entity };
      }
    } catch {
      // fall through to keyword router
    }
  }
  return keywordRoute(question);
}
