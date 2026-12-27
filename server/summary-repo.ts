import { and, desc, eq } from "drizzle-orm";
import { inningsSummaries } from "@/db/schema";
import { hasOnlyAllowedNumbers } from "@/lib/commentary";
import { getDb } from "@/lib/db";
import { callLlm } from "@/lib/llm";
import { isWatched, publishMatchEvent } from "./bus";
import { buildSummaryHighlights } from "./summary-stats";

export async function generateInningsSummary(matchId: string, cycle: number, innings: number) {
  const db = getDb();
  const [existing] = await db
    .select({ summary: inningsSummaries.summary, highlights: inningsSummaries.highlights })
    .from(inningsSummaries)
    .where(
      and(
        eq(inningsSummaries.matchId, matchId),
        eq(inningsSummaries.cycle, cycle),
        eq(inningsSummaries.innings, innings),
      ),
    );
  if (existing) return existing;

  const { highlights, allowedNumbers } = await buildSummaryHighlights(db, matchId, cycle, innings);
  const fallback = `Innings ${innings} wrap: ${highlights.join(" | ")}.`;
  const ai = isWatched(matchId)
    ? await callLlm(
        `Highlights: ${highlights.join("; ")}`,
        "Summarize these 3 cricket innings highlights in 1 crisp sentence without inventing numbers.",
        5000,
      )
    : null;
  const summary = ai && hasOnlyAllowedNumbers(ai, allowedNumbers) ? ai : fallback;

  await db
    .insert(inningsSummaries)
    .values({ matchId, cycle, innings, summary, highlights })
    .onConflictDoNothing();
  const payload = { cycle, innings, summary, highlights };
  publishMatchEvent({ type: "summary", matchId, payload });
  return payload;
}

export async function getLatestSummary(matchId: string) {
  const [row] = await getDb()
    .select({
      cycle: inningsSummaries.cycle,
      innings: inningsSummaries.innings,
      summary: inningsSummaries.summary,
      highlights: inningsSummaries.highlights,
    })
    .from(inningsSummaries)
    .where(eq(inningsSummaries.matchId, matchId))
    .orderBy(desc(inningsSummaries.cycle), desc(inningsSummaries.innings))
    .limit(1);
  return row ?? null;
}
