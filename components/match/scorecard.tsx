"use client";

import { computeInningsStats, formatOvers } from "@/lib/cricket/stats";
import { useMatchWs } from "@/lib/hooks/use-match-ws";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BallStrip } from "./ball-strip";

export function Scorecard() {
  useMatchWs("demo");
  const { token, user } = useAuthStore();
  const { title, balls, status, isOffline } = useMatchStore();

  async function sim(action: "start" | "pause" | "step" | "reset") {
    if (!token) return;
    await fetch("/api/matches/demo/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action }),
    });
  }

  const latest = balls[balls.length - 1];
  const s = latest?.score;
  const stats = latest ? computeInningsStats(balls, latest.innings) : null;
  const s1 = latest && stats ? stats.batters[latest.striker] : null;
  const s2 = latest && stats ? stats.batters[latest.non_striker] : null;
  const bw = latest && stats ? stats.bowlers[latest.bowler] : null;
  const badge = isOffline ? "Offline · stale" : status;

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="flex flex-row items-center justify-between gap-2">
        <CardTitle className="truncate">{title}</CardTitle>
        <span className="shrink-0 rounded-full border px-2 py-0.5 text-xs capitalize text-muted-foreground">
          {badge}
        </span>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        <div className="flex items-baseline justify-between" aria-live="polite">
          <span className="text-2xl font-bold">{s ? `${s.runs}/${s.wickets}` : "0/0"}</span>
          <span className="text-muted-foreground">
            Overs {s ? formatOvers(s.legalBalls) : "0.0"} · RR {s?.runRate ?? 0}
          </span>
        </div>
        {s?.target && <p className="text-xs text-muted-foreground">Target: {s.target}</p>}
        {latest && (
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            <span>
              {latest.striker}* {s1 ? `${s1.runs}(${s1.balls})` : "0(0)"} · {latest.non_striker}{" "}
              {s2 ? `${s2.runs}(${s2.balls})` : "0(0)"}
            </span>
            <span>
              Bowler: {latest.bowler}{" "}
              {bw ? `${formatOvers(bw.legalBalls)}-${bw.runsConceded}-${bw.wickets}` : "0.0-0-0"}
            </span>
          </div>
        )}
        <BallStrip balls={balls} />
        {user?.role === "admin" && (
          <div className="flex flex-wrap gap-2 pt-2">
            {(["start", "pause", "step", "reset"] as const).map((act) => (
              <Button key={act} size="sm" variant="outline" onClick={() => sim(act)}>
                {act}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
