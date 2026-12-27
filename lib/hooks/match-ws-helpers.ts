import type { BallRecord, ChatItem, MatchDetails, SummaryItem } from "@/lib/stores/match-types";

async function getJson(url: string) {
  const res = await fetch(url);
  return res.ok ? res.json() : null;
}

/** Title and conditions only; null chat and summary leave the current ones in place. */
export async function fetchMatchInfo(matchId: string): Promise<MatchDetails> {
  const match = await getJson(`/api/matches/${matchId}`);
  return { title: match?.match?.title ?? null, conditions: match?.conditions ?? null, chat: null, summary: null };
}

/** Title, conditions, chat and summary: the parts a WebSocket replay does not carry. */
export async function fetchMatchDetails(matchId: string): Promise<MatchDetails> {
  const [info, chat, summary] = await Promise.all([
    fetchMatchInfo(matchId),
    getJson(`/api/matches/${matchId}/chat`),
    getJson(`/api/matches/${matchId}/summary`),
  ]);
  return {
    ...info,
    chat: chat?.messages ?? null,
    summary: summary?.summary ?? null,
  };
}

export async function fetchMatchSnapshot(matchId: string): Promise<{ balls: BallRecord[]; details: MatchDetails }> {
  const [details, ballsJson] = await Promise.all([
    fetchMatchDetails(matchId),
    getJson(`/api/matches/${matchId}/balls?since=0`),
  ]);
  if (!ballsJson) throw new Error("Could not load live match data");
  return { balls: ballsJson.balls ?? [], details };
}

interface WsActions {
  applyBall: (ball: BallRecord) => "applied" | "ignored" | "gap";
  setBallCommentary: (seq: number, commentary: string) => void;
  addChatMessage: (msg: ChatItem) => void;
  setSummary: (summary: SummaryItem) => void;
  getLastSeq: () => number;
  onGap: () => void;
}

export function handleMatchWsMessage(raw: string, ws: WebSocket | null, actions: WsActions) {
  let msg: Record<string, unknown>;
  try {
    msg = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return;
  }
  if (msg.type === "ball" && msg.ball) {
    if (actions.applyBall(msg.ball as BallRecord) === "gap") actions.onGap();
  } else if (msg.type === "commentary" && typeof msg.seq === "number" && typeof msg.commentary === "string") {
    actions.setBallCommentary(msg.seq, msg.commentary);
  } else if (msg.type === "summary" && typeof msg.summary === "string") {
    actions.setSummary({
      cycle: typeof msg.cycle === "number" ? msg.cycle : 1,
      innings: typeof msg.innings === "number" ? msg.innings : 1,
      summary: msg.summary,
      highlights: Array.isArray(msg.highlights) ? (msg.highlights as string[]) : [],
    });
  } else if (msg.type === "chat" && msg.message) {
    actions.addChatMessage(msg.message as ChatItem);
  } else if (msg.type === "hb" && typeof msg.seq === "number" && msg.seq > actions.getLastSeq()) {
    ws?.close();
  }
}
