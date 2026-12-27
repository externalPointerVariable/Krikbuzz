import { HugeiconsIcon } from "@hugeicons/react";
import { CricketBatIcon, UserIcon, ZapIcon } from "@hugeicons/core-free-icons";
import { formatOvers, type BatterStat, type BowlerStat } from "@/lib/cricket/stats";

interface ScorecardPlayersProps {
  striker: string;
  nonStriker: string;
  bowler: string;
  strikerStat: BatterStat | null;
  nonStrikerStat: BatterStat | null;
  bowlerStat: BowlerStat | null;
}

export function ScorecardPlayers({
  striker,
  nonStriker,
  bowler,
  strikerStat,
  nonStrikerStat,
  bowlerStat,
}: ScorecardPlayersProps) {
  const tiles = [
    {
      label: "On strike",
      icon: CricketBatIcon,
      name: striker,
      main: String(strikerStat ? strikerStat.runs : 0),
      sub: `(${strikerStat ? strikerStat.balls : 0})`,
    },
    {
      label: "Non-striker",
      icon: UserIcon,
      name: nonStriker,
      main: String(nonStrikerStat ? nonStrikerStat.runs : 0),
      sub: `(${nonStrikerStat ? nonStrikerStat.balls : 0})`,
    },
    {
      label: "Bowling",
      icon: ZapIcon,
      name: bowler,
      main: bowlerStat ? `${bowlerStat.wickets}/${bowlerStat.runsConceded}` : "0/0",
      sub: `(${bowlerStat ? `${formatOvers(bowlerStat.legalBalls)} ov, ${bowlerStat.maidens}m` : "0.0 ov"})`,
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
          <div className="truncate font-semibold">{t.name}</div>
          <div className="text-lg font-bold tabular-nums">
            {t.main} <span className="text-xs font-normal text-muted-foreground">{t.sub}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
