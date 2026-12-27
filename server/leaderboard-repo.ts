import { and, asc, desc, eq, sql } from "drizzle-orm";
import { predictions, users } from "@/db/schema";
import { getDb } from "@/lib/db";

export async function getLeaderboard(matchId: string) {
  const totalPts = sql<number>`COALESCE(SUM(${predictions.points}), 0)::int`;
  const exactPicks = sql<number>`COUNT(*) FILTER (WHERE ${predictions.points} = 10)::int`;
  return getDb()
    .select({ user_id: users.id, name: users.name, total_points: totalPts, exact_picks: exactPicks })
    .from(predictions)
    .innerJoin(users, eq(users.id, predictions.userId))
    .where(and(eq(predictions.matchId, matchId), sql`${predictions.points} IS NOT NULL`))
    .groupBy(users.id, users.name)
    .orderBy(desc(totalPts), desc(exactPicks), asc(sql`MIN(${predictions.createdAt})`))
    .limit(50);
}
