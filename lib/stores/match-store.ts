import { create } from "zustand";
import type { MatchConditions } from "@/lib/cricket/conditions";
import type { BallRecord, ChatItem, SummaryItem, WsStatus } from "./match-types";

export type { BallRecord, ChatItem, SummaryItem, WsStatus };

interface MatchState {
  title: string;
  conditions: MatchConditions | null;
  balls: BallRecord[];
  chatMessages: ChatItem[];
  summary: SummaryItem | null;
  lastSeq: number;
  status: WsStatus;
  loading: boolean;
  error: string | null;
  isOffline: boolean;
  setSnapshot: (title: string, balls: BallRecord[], chatMessages?: ChatItem[], summary?: SummaryItem | null, conditions?: MatchConditions | null) => void;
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
  title: "Demo Match",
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
  setSnapshot: (title, balls, chatMessages = [], summary = null, conditions = null) => {
    const lastSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;
    set({ title, balls, chatMessages, summary, conditions, lastSeq, loading: false, error: null });
  },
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
