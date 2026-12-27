import { cn } from "cn";
import { HugeiconsIcon } from "@hugeicons/react";
import { ChartLineData01Icon, FlameIcon, Target02Icon } from "@hugeicons/core-free-icons";
import { formatOvers } from "@/lib/cricket/stats";
import { Skeleton } from "@/components/ui/skeleton";
import { FixedNumber } from "./fixed-number";

interface ScoreSummaryProps {
  loading: boolean;
  innings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  runRate: number;
  target: number | null;
  reqRr: string | null;
}

export function ScorecardScore({ loading, innings, runs, wickets, legalBalls, runRate, target, reqRr }: ScoreSummaryProps) {
  const stats = [
    { label: "Target", icon: Target02Icon, value: target?.toString() },
    { label: "Run rate", icon: ChartLineData01Icon, value: runRate.toFixed(2) },
    { label: "Required", icon: FlameIcon, value: reqRr, className: reqRr ? "text-warning" : undefined },
  ];

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between" aria-live="polite">
      <div>
        <div className="text-sm font-semibold text-primary">Innings <FixedNumber value={loading ? null : innings} chars={1} /></div>
        <div className="font-condensed text-6xl font-bold leading-none tabular-nums sm:text-8xl">
          {loading ? <Skeleton className="h-[1em] w-48 sm:w-72" /> : (
            <>
              {runs}/{wickets}{" "}
              <span className="text-2xl text-muted-foreground sm:text-3xl">{formatOvers(legalBalls)} ov</span>
            </>
          )}
        </div>
      </div>
      {/* All three are always present, so Target and Required arriving never move Run rate. */}
      <div className="flex gap-6 font-condensed tabular-nums">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-16">
            <div className="flex items-center gap-1 font-sans text-xs text-muted-foreground">
              <HugeiconsIcon icon={stat.icon} aria-hidden="true" className="size-3.5" />{stat.label}
            </div>
            <div className={cn("text-3xl font-bold", stat.className)}>{(!loading && stat.value) || "–"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
