import type { MatchConditions } from "@/lib/cricket/conditions";
import type { BallRecord, ChatItem, SummaryItem } from "@/lib/stores/match-types";

export interface MatchSnapshot {
  title: string;
  conditions: MatchConditions | null;
  balls: BallRecord[];
  chat: ChatItem[];
  summary: SummaryItem | null;
}

export async function fetchMatchSnapshot(matchId: string): Promise<MatchSnapshot> {
  const [mRes, bRes, cRes, sRes] = await Promise.all([
    fetch(`/api/matches/${matchId}`),
    fetch(`/api/matches/${matchId}/balls?since=0`),
    fetch(`/api/matches/${matchId}/chat`),
    fetch(`/api/matches/${matchId}/summary`),
  ]);
  if (!mRes.ok && !bRes.ok) {
    throw new Error("Could not load live match data");
  }
  const mJson = mRes.ok ? await mRes.json() : null;
  return {
    title: mJson?.match?.title || "Demo Match",
    conditions: mJson?.conditions ?? null,
    balls: bRes.ok ? (await bRes.json()).balls || [] : [],
    chat: cRes.ok ? (await cRes.json()).messages || [] : [],
    summary: sRes.ok ? (await sRes.json()).summary ?? null : null,
  };
}

interface WsActions {
  applyBall: (ball: BallRecord) => "applied" | "ignored" | "gap";
  setBallCommentary: (seq: number, commentary: string) => void;
  addChatMessage: (msg: ChatItem) => void;
  setSummary: (summary: SummaryItem) => void;
  getLastSeq: () => number;
}

export function handleMatchWsMessage(raw: string, ws: WebSocket | null, actions: WsActions) {
  let msg: Record<string, unknown>;
  try {
    msg = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return;
  }
  if (msg.type === "ball" && msg.ball) {
    if (actions.applyBall(msg.ball as BallRecord) === "gap") ws?.close();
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
