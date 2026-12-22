import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guards";
import { query } from "@/lib/db";
import { moderateText } from "@/lib/moderation";
import { checkRateLimit } from "@/lib/ratelimit";
import { publishMatchEvent } from "@/server/bus";

const chatSchema = z.object({
  text: z.string().trim().min(1).max(280),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const res = await query(
    `SELECT c.id, c.match_id, c.user_id, u.name AS user_name, c.text, c.created_at
     FROM chat_messages c
     JOIN users u ON u.id = c.user_id
     WHERE c.match_id = $1
     ORDER BY c.created_at DESC
     LIMIT 30`,
    [id],
  );
  return NextResponse.json({ messages: res.rows.reverse() }, { status: 200 });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireUser(req);
  if (auth.error) return auth.error;
  if (!checkRateLimit(`chat:${auth.user.id}`, 5, 10_000)) {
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
  const res = await query(
    `INSERT INTO chat_messages (match_id, user_id, text)
     VALUES ($1, $2, $3)
     RETURNING id, match_id, user_id, text, created_at`,
    [id, auth.user.id, parsed.data.text],
  );
  const message = { ...res.rows[0], user_name: auth.user.name };
  publishMatchEvent({ type: "chat", matchId: id, payload: { message } });
  return NextResponse.json({ message }, { status: 201 });
}
