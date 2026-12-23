import { NextResponse } from "next/server";
import { z } from "zod";
import { classifyAskIntent } from "@/lib/ask-intents";
import { requireUser } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/ratelimit";
import { getMatchSeq, runAskIntent } from "@/server/ask-queries";

const askSchema = z.object({ question: z.string().trim().min(2).max(200) });

const globalForAsk = globalThis as unknown as {
  __askCache?: Map<string, string>;
};

function getAskCache() {
  if (!globalForAsk.__askCache) globalForAsk.__askCache = new Map();
  return globalForAsk.__askCache;
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireUser(req);
  if (auth.error) return auth.error;
  if (!checkRateLimit(`ask:${auth.user.id}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many questions. Wait a moment." }, { status: 429 });
  }

  const parsed = askSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Question must be 2–200 chars" }, { status: 400 });
  }

  const { id } = await context.params;
  const seq = await getMatchSeq(id);
  const key = `${id}:${parsed.data.question.toLowerCase()}:${seq}`;
  const cache = getAskCache();
  if (cache.has(key)) {
    return NextResponse.json({ answer: cache.get(key) }, { status: 200 });
  }

  const { intent, entity } = await classifyAskIntent(parsed.data.question);
  const answer = await runAskIntent(id, intent, entity);
  if (cache.size > 500) cache.clear();
  cache.set(key, answer);
  return NextResponse.json({ answer }, { status: 200 });
}
