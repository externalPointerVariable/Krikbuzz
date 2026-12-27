import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { chatMessages, users } from "@/db/schema";
import { requireUser } from "@/lib/auth/guards";
import { getDb } from "@/lib/db";
import { chatSchema } from "@/lib/match-schemas";
import { moderateText } from "@/lib/moderation";
import { pgErrorCode } from "@/lib/pg-error";
import { checkAsyncRateLimit } from "@/lib/ratelimit";
import { publishMatchEvent } from "@/server/bus";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const rows = await getDb()
    .select({
      id: chatMessages.id,
      match_id: chatMessages.matchId,
      user_id: chatMessages.userId,
      user_name: users.name,
      text: chatMessages.text,
      created_at: chatMessages.createdAt,
    })
    .from(chatMessages)
    .innerJoin(users, eq(users.id, chatMessages.userId))
    .where(eq(chatMessages.matchId, id))
    .orderBy(desc(chatMessages.createdAt))
    .limit(30);

  return NextResponse.json({ messages: rows.reverse() }, { status: 200 });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireUser(req);
  if (auth.error) return auth.error;
  if (!(await checkAsyncRateLimit(`chat:${auth.user.id}`, 5, 10_000))) {
    return NextResponse.json({ error: "Too many messages. Slow down." }, { status: 429 });
  }

  const parsed = chatSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Message must be 1–280 chars" }, { status: 400 });
  }

  const mod = await moderateText(parsed.data.text);
  if (!mod.allowed) {
    return NextResponse.json({ error: "Message blocked by moderation" }, { status: 422 });
  }

  const { id } = await context.params;
  let row: typeof chatMessages.$inferSelect;
  try {
    [row] = await getDb()
      .insert(chatMessages)
      .values({ matchId: id, userId: auth.user.id, text: parsed.data.text })
      .returning();
  } catch (err: unknown) {
    if (pgErrorCode(err) === "23503") {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }
    throw err;
  }

  const message = {
    id: row.id,
    match_id: row.matchId,
    user_id: row.userId,
    user_name: auth.user.name,
    text: row.text,
    created_at: row.createdAt,
  };
  publishMatchEvent({ type: "chat", matchId: id, payload: { message } });
  return NextResponse.json({ message }, { status: 201 });
}
