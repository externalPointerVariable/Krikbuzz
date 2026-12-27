import { HugeiconsIcon } from "@hugeicons/react";
import { ChartLineData01Icon, FlameIcon, Target02Icon } from "@hugeicons/core-free-icons";
import { formatOvers } from "@/lib/cricket/stats";

interface ScoreSummaryProps {
  innings: number;
  runs: number;
  wickets: number;
  legalBalls: number;
  runRate: number;
  target: number | null;
  reqRr: string | null;
}

export function ScorecardScore({ innings, runs, wickets, legalBalls, runRate, target, reqRr }: ScoreSummaryProps) {
  return (
    <div className="flex min-h-24 flex-wrap items-end justify-between gap-4" aria-live="polite">
      <div>
        <div className="text-sm font-semibold text-primary">Innings {innings}</div>
        <div className="font-condensed text-6xl font-bold leading-none tabular-nums sm:text-8xl">
          {runs}/{wickets}{" "}
          <span className="text-2xl text-muted-foreground sm:text-3xl">{formatOvers(legalBalls)} ov</span>
        </div>
      </div>
      <div className="flex gap-6 font-condensed tabular-nums">
        {target !== null && (
          <div>
            <div className="flex items-center gap-1 font-sans text-xs text-muted-foreground">
              <HugeiconsIcon icon={Target02Icon} aria-hidden="true" className="size-3.5" />Target
            </div>
            <div className="text-3xl font-bold">{target}</div>
          </div>
        )}
        <div>
          <div className="flex items-center gap-1 font-sans text-xs text-muted-foreground">
            <HugeiconsIcon icon={ChartLineData01Icon} aria-hidden="true" className="size-3.5" />Run rate
          </div>
          <div className="text-3xl font-bold">{runRate}</div>
        </div>
        {reqRr && (
          <div>
            <div className="flex items-center gap-1 font-sans text-xs text-muted-foreground">
              <HugeiconsIcon icon={FlameIcon} aria-hidden="true" className="size-3.5" />Required
            </div>
            <div className="text-3xl font-bold text-warning">{reqRr}</div>
          </div>
        )}
      </div>
    </div>
  );
}
