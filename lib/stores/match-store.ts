import { create } from "zustand";
import type { MatchConditions } from "@/lib/cricket/conditions";

export interface BallRecord {
  seq: number;
  innings: number;
  over_no?: number;
  ball_no?: number;
  striker: string;
  non_striker: string;
  bowler: string;
  runs_bat: number;
  extra_runs: number;
  extra_type: string | null;
  wicket_type: string | null;
  commentary?: string | null;
  score: { runs: number; wickets: number; legalBalls: number; runRate: number; target: number | null };
}

export interface ChatItem { id: string; user_name: string; text: string; created_at: string; }
export interface SummaryItem { cycle: number; innings: number; summary: string; highlights: string[]; }
export type WsStatus = "connecting" | "live" | "reconnecting";

interface MatchState {
  title: string;
  conditions: MatchConditions | null;
  balls: BallRecord[];
  chatMessages: ChatItem[];
  summary: SummaryItem | null;
  lastSeq: number;
  status: WsStatus;
  isOffline: boolean;
  setSnapshot: (title: string, balls: BallRecord[], chatMessages?: ChatItem[], summary?: SummaryItem | null, conditions?: MatchConditions | null) => void;
  applyBall: (ball: BallRecord) => "applied" | "ignored" | "gap";
  setBallCommentary: (seq: number, commentary: string) => void;
  addChatMessage: (msg: ChatItem) => void;
  setSummary: (summary: SummaryItem) => void;
  setStatus: (status: WsStatus) => void;
  setOffline: (isOffline: boolean) => void;
  reset: () => void;
}

export const useMatchStore = create<MatchState>((set, get) => ({
  title: "Demo Match",
  conditions: null,
  balls: [],
  chatMessages: [],
  summary: null,
  lastSeq: 0,
  status: "connecting",
  isOffline: false,
  setSnapshot: (title, balls, chatMessages = [], summary = null, conditions = null) => {
    const lastSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;
    set({ title, balls, chatMessages, summary, conditions, lastSeq });
  },
  applyBall: (ball) => {
    const { lastSeq, balls } = get();
    if (ball.seq <= lastSeq) return "ignored";
    if (lastSeq > 0 && ball.seq > lastSeq + 1) return "gap";
    set({ balls: [...balls, ball], lastSeq: ball.seq });
    return "applied";
  },
  setBallCommentary: (seq, commentary) =>
    set((s) => ({ balls: s.balls.map((b) => (b.seq === seq ? { ...b, commentary } : b)) })),
  addChatMessage: (msg) =>
    set((s) => (s.chatMessages.some((m) => m.id === msg.id) ? s : { chatMessages: [...s.chatMessages.slice(-49), msg] })),
  setSummary: (summary) => set({ summary }),
  setStatus: (status) => set({ status }),
  setOffline: (isOffline) => set({ isOffline }),
  reset: () =>
    set({ title: "Demo Match", conditions: null, balls: [], chatMessages: [], summary: null, lastSeq: 0, status: "connecting", isOffline: false }),
}));
