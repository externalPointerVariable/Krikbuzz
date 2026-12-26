"use client";

import { computeInningsStats, formatOvers } from "@/lib/cricket/stats";
import { useMatchWs } from "@/lib/hooks/use-match-ws";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Button } from "@/components/ui/button";
import { BallStrip } from "./ball-strip";

export function Scorecard() {
  useMatchWs("demo");
  const { token, user } = useAuthStore();
  const { title, conditions, balls, status, isOffline } = useMatchStore();

  async function sim(action: "start" | "pause" | "step" | "reset") {
    if (!token) return;
    await fetch("/api/matches/demo/simulate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ action }),
    });
    const since = useMatchStore.getState().lastSeq;
    const bRes = await fetch(`/api/matches/demo/balls?since=${since}`);
    if (bRes.ok) {
      for (const b of (await bRes.json()).balls || []) useMatchStore.getState().applyBall(b);
    }
  }

  const latest = balls[balls.length - 1];
  const s = latest?.score;
  const stats = latest ? computeInningsStats(balls, latest.innings) : null;
  const s1 = latest && stats ? stats.batters[latest.striker] : null;
  const s2 = latest && stats ? stats.batters[latest.non_striker] : null;
  const bw = latest && stats ? stats.bowlers[latest.bowler] : null;
  const reqRr = s?.target && s.legalBalls < 120 ? (((s.target - s.runs) * 6) / (120 - s.legalBalls)).toFixed(2) : null;

  return (
    <section aria-label="Scoreboard" className="flex flex-col gap-5 rounded-[20px] border border-[#2C4563] bg-gradient-to-b from-[#17324A] to-[#131C2E] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-lg font-semibold text-[#EEF2F8] sm:text-xl">{title}</h1>
        <span className={`rounded-full px-3.5 py-1 text-xs font-bold uppercase ${isOffline ? "bg-[#24314A] text-[#AAB8CE]" : "bg-[#FF6B5E] text-[#1A0503]"}`}>
          {isOffline ? "Offline · stale" : status === "live" ? "● LIVE" : status}
        </span>
      </div>
      {conditions && (
        <p className="text-xs text-[#AAB8CE] sm:text-sm">
          {conditions.stadium.name}, {conditions.stadium.country} · {conditions.stadium.pitch_type} pitch · Humidity {conditions.humidityPct}% · Wind {conditions.windSpeedKmh} km/h · Dew {conditions.dewFactor}
        </p>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4" aria-live="polite">
        <div>
          <div className="text-sm font-semibold text-[#C6F24E]">Innings {latest?.innings ?? 1}</div>
          <div className="font-[family-name:var(--font-condensed)] text-6xl font-bold leading-none sm:text-8xl">
            {s ? `${s.runs}/${s.wickets}` : "0/0"}{" "}
            <span className="text-2xl text-[#AAB8CE] sm:text-3xl">{s ? formatOvers(s.legalBalls) : "0.0"} ov</span>
          </div>
        </div>
        <div className="flex gap-6 font-[family-name:var(--font-condensed)]">
          {s?.target && <div><div className="font-sans text-xs text-[#AAB8CE]">Target</div><div className="text-3xl font-bold">{s.target}</div></div>}
          <div><div className="font-sans text-xs text-[#AAB8CE]">Run rate</div><div className="text-3xl font-bold">{s?.runRate ?? "0.00"}</div></div>
          {reqRr && <div><div className="font-sans text-xs text-[#AAB8CE]">Required</div><div className="text-3xl font-bold text-[#FFC857]">{reqRr}</div></div>}
        </div>
      </div>
      {latest && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-xl bg-[#0B1220] px-4 py-3">
            <div className="text-xs text-[#AAB8CE]">On strike</div>
            <div className="truncate font-semibold">{latest.striker}</div>
            <div className="text-lg font-bold">{s1 ? s1.runs : 0} <span className="text-xs font-normal text-[#AAB8CE]">({s1 ? s1.balls : 0})</span></div>
          </div>
          <div className="rounded-xl bg-[#0B1220] px-4 py-3">
            <div className="text-xs text-[#AAB8CE]">Non-striker</div>
            <div className="truncate font-semibold">{latest.non_striker}</div>
            <div className="text-lg font-bold">{s2 ? s2.runs : 0} <span className="text-xs font-normal text-[#AAB8CE]">({s2 ? s2.balls : 0})</span></div>
          </div>
          <div className="rounded-xl bg-[#0B1220] px-4 py-3">
            <div className="text-xs text-[#AAB8CE]">Bowling</div>
            <div className="truncate font-semibold">{latest.bowler}</div>
            <div className="text-lg font-bold">{bw ? `${bw.wickets}/${bw.runsConceded}` : "0/0"} <span className="text-xs font-normal text-[#AAB8CE]">({bw ? `${formatOvers(bw.legalBalls)} · ${bw.maidens}m` : "0.0"})</span></div>
          </div>
        </div>
      )}
      <BallStrip balls={balls} />
      {user?.role === "admin" && (
        <div className="flex flex-wrap gap-2 pt-1">
          {(["start", "pause", "step", "reset"] as const).map((act) => (
            <Button key={act} size="sm" variant="outline" className="border-[#2C4563] bg-[#0B1220] text-[#EEF2F8] hover:bg-[#1B2740]" onClick={() => sim(act)}>
              {act}
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}
