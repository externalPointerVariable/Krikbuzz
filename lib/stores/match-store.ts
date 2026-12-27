import { create } from "zustand";
import type { MatchConditions } from "@/lib/cricket/conditions";
import type { BallRecord, ChatItem, MatchDetails, SummaryItem, WsStatus } from "./match-types";

export type { BallRecord };

interface MatchState {
  title: string | null;
  conditions: MatchConditions | null;
  balls: BallRecord[];
  chatMessages: ChatItem[];
  summary: SummaryItem | null;
  lastSeq: number;
  status: WsStatus;
  loading: boolean;
  error: string | null;
  isOffline: boolean;
  setSnapshot: (balls: BallRecord[]) => void;
  setDetails: (details: MatchDetails) => void;
  applyBall: (ball: BallRecord) => "applied" | "ignored" | "gap";
  setBallCommentary: (seq: number, commentary: string) => void;
  addChatMessage: (msg: ChatItem) => void;
  setSummary: (summary: SummaryItem) => void;
  setStatus: (status: WsStatus) => void;
  setError: (error: string | null) => void;
  setOffline: (isOffline: boolean) => void;
  reset: () => void;
}

const initialState = {
  title: null,
  conditions: null,
  balls: [],
  chatMessages: [],
  summary: null,
  lastSeq: 0,
  status: "connecting" as WsStatus,
  loading: true,
  error: null,
  isOffline: false,
};

export const useMatchStore = create<MatchState>()((set, get) => ({
  ...initialState,
  setSnapshot: (balls) => set({ balls, lastSeq: balls.at(-1)?.seq ?? 0, loading: false, error: null }),
  setDetails: ({ title, conditions, chat, summary }) =>
    set((s) => {
      const newest = chat?.at(-1)?.created_at ?? "";
      // Keep messages that arrived over the socket while the fetch was in flight.
      const late = s.chatMessages.filter((m) => m.created_at > newest);
      return {
        title: title ?? s.title,
        conditions: conditions ?? s.conditions,
        summary: summary ?? s.summary,
        chatMessages: chat ? [...chat, ...late] : s.chatMessages,
      };
    }),
  applyBall: (ball) => {
    const { lastSeq, balls } = get();
    if (ball.seq <= lastSeq) return "ignored";
    if (lastSeq > 0 && ball.seq > lastSeq + 1) return "gap";
    set({ balls: [...balls, ball], lastSeq: ball.seq, loading: false, error: null });
    return "applied";
  },
  setBallCommentary: (seq, commentary) =>
    set((s) => ({ balls: s.balls.map((b) => (b.seq === seq ? { ...b, commentary } : b)) })),
  addChatMessage: (msg) =>
    set((s) => (s.chatMessages.some((m) => m.id === msg.id) ? s : { chatMessages: [...s.chatMessages.slice(-49), msg] })),
  setSummary: (summary) => set({ summary }),
  setStatus: (status) => set({ status }),
  setError: (error) => set({ error, loading: false }),
  setOffline: (isOffline) => set({ isOffline }),
  reset: () => set(initialState),
}));
