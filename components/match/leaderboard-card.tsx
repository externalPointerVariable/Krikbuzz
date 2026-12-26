"use client";

import { useEffect, useState } from "react";
import { useMatchStore } from "@/lib/stores/match-store";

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
    <section aria-label="Leaderboard" className="flex flex-col gap-3 rounded-[20px] border border-[#24314A] bg-[#131C2E] p-5">
      <h2 className="text-base font-semibold">Leaderboard</h2>
      {rows.length === 0 ? (
        <p className="text-xs text-[#AAB8CE]">No scored predictions yet.</p>
      ) : (
        <div className="flex flex-col divide-y divide-[#24314A] text-sm">
          {rows.map((r, idx) => (
            <div key={r.user_id} className="flex items-center justify-between py-2">
              <span className="truncate">
                <span className="mr-2 font-semibold text-[#C6F24E]">{idx + 1}.</span>
                {r.name}
              </span>
              <span className="shrink-0 font-semibold text-[#EEF2F8]">
                {r.total_points} pts <span className="text-xs font-normal text-[#AAB8CE]">({r.exact_picks})</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
