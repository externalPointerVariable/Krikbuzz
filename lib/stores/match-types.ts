export interface BallRecord {
  seq: number;
  cycle?: number;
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

export interface ChatItem {
  id: string;
  user_name: string;
  text: string;
  created_at: string;
}

export interface SummaryItem {
  cycle: number;
  innings: number;
  summary: string;
  highlights: string[];
}

export type WsStatus = "connecting" | "live" | "reconnecting";
