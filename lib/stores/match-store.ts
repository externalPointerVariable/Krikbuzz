import { create } from "zustand";

export interface BallRecord {
  seq: number;
  innings: number;
  striker: string;
  non_striker: string;
  bowler: string;
  runs_bat: number;
  extra_runs: number;
  extra_type: string | null;
  wicket_type: string | null;
  score: { runs: number; wickets: number; legalBalls: number; runRate: number; target: number | null };
}

export interface ChatItem {
  id: string;
  user_name: string;
  text: string;
  created_at: string;
}

export type WsStatus = "connecting" | "live" | "reconnecting";

interface MatchState {
  title: string;
  balls: BallRecord[];
  chatMessages: ChatItem[];
  lastSeq: number;
  status: WsStatus;
  setSnapshot: (title: string, balls: BallRecord[], chatMessages?: ChatItem[]) => void;
  applyBall: (ball: BallRecord) => "applied" | "ignored" | "gap";
  addChatMessage: (msg: ChatItem) => void;
  setStatus: (status: WsStatus) => void;
  reset: () => void;
}

export const useMatchStore = create<MatchState>((set, get) => ({
  title: "Demo Match",
  balls: [],
  chatMessages: [],
  lastSeq: 0,
  status: "connecting",
  setSnapshot: (title, balls, chatMessages = []) => {
    const lastSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;
    set({ title, balls, chatMessages, lastSeq });
  },
  applyBall: (ball) => {
    const { lastSeq, balls } = get();
    if (ball.seq <= lastSeq) return "ignored";
    if (lastSeq > 0 && ball.seq > lastSeq + 1) return "gap";
    set({ balls: [...balls, ball], lastSeq: ball.seq });
    return "applied";
  },
  addChatMessage: (msg) =>
    set((s) =>
      s.chatMessages.some((m) => m.id === msg.id)
        ? s
        : { chatMessages: [...s.chatMessages.slice(-49), msg] },
    ),
  setStatus: (status) => set({ status }),
  reset: () =>
    set({ title: "Demo Match", balls: [], chatMessages: [], lastSeq: 0, status: "connecting" }),
}));
