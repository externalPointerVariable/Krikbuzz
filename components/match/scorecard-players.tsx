import { HugeiconsIcon } from "@hugeicons/react";
import { CricketBatIcon, UserIcon, ZapIcon } from "@hugeicons/core-free-icons";
import { computeInningsStats, formatOvers } from "@/lib/cricket/stats";
import type { BallRecord } from "@/lib/stores/match-types";
import { Skeleton } from "@/components/ui/skeleton";

export function ScorecardPlayers({ balls, loading }: { balls: BallRecord[]; loading: boolean }) {
  const latest = balls.at(-1);
  const stats = latest && computeInningsStats(balls, latest.innings, latest.cycle);
  const batter = (name?: string) => {
    const s = name ? stats?.batters[name] : undefined;
    return { name, main: String(s?.runs ?? 0), sub: `(${s?.balls ?? 0})` };
  };
  const bowl = latest && stats?.bowlers[latest.bowler];
  const tiles = [
    { label: "On strike", icon: CricketBatIcon, ...batter(latest?.striker) },
    { label: "Non-striker", icon: UserIcon, ...batter(latest?.non_striker) },
    {
      label: "Bowling",
      icon: ZapIcon,
      name: latest?.bowler,
      main: `${bowl?.wickets ?? 0}/${bowl?.runsConceded ?? 0}`,
      sub: `(${formatOvers(bowl?.legalBalls ?? 0)} ov, ${bowl?.maidens ?? 0}m)`,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      {tiles.map((t) => (
        <div key={t.label} className="min-w-0 rounded-xl bg-background px-4 py-3">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <HugeiconsIcon icon={t.icon} aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{t.label}</span>
          </div>
          <div className="flex h-5 items-center font-semibold">
            {loading ? <Skeleton className="h-3.5 w-28" /> : <span className="truncate">{t.name ?? "—"}</span>}
          </div>
          <div className="flex h-7 items-center text-lg font-bold tabular-nums">
            {loading ? <Skeleton className="h-5 w-16" /> : (
              <span>{t.main} <span className="text-xs font-normal text-muted-foreground">{t.sub}</span></span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
