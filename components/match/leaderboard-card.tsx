"use client";

import { useEffect, useState } from "react";
import { useMatchStore } from "@/lib/stores/match-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface LeaderRow {
  user_id: string;
  name: string;
  total_points: number;
  exact_picks: number;
}

export function LeaderboardCard() {
  const balls = useMatchStore((s) => s.balls);
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const latestLegal = balls[balls.length - 1]?.score.legalBalls ?? 0;

  useEffect(() => {
    fetch("/api/matches/demo/leaderboard")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.leaderboard) setRows(d.leaderboard);
      })
      .catch(() => {});
  }, [latestLegal]);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Leaderboard</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-2 text-sm">
        {rows.length === 0 ? (
          <p className="text-xs text-muted-foreground">No scored predictions yet.</p>
        ) : (
          rows.map((r, idx) => (
            <div key={r.user_id} className="flex items-center justify-between">
              <span>{idx + 1}. {r.name}</span>
              <span className="font-medium">{r.total_points} pts ({r.exact_picks} exact)</span>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
