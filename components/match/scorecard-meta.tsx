import { HugeiconsIcon } from "@hugeicons/react";
import {
  CricketBatIcon,
  DropletIcon,
  FastWindIcon,
  Location01Icon,
  ThermometerWarmIcon,
} from "@hugeicons/core-free-icons";
import type { MatchConditions } from "@/lib/cricket/conditions";

export function ScorecardConditions({ conditions }: { conditions: MatchConditions }) {
  const items = [
    { icon: Location01Icon, text: `${conditions.stadium.name}, ${conditions.stadium.country}` },
    { icon: CricketBatIcon, text: `${conditions.stadium.pitch_type} pitch`, cap: true },
    { icon: DropletIcon, text: `Humidity ${conditions.humidityPct}%` },
    { icon: FastWindIcon, text: `Wind ${conditions.windSpeedKmh} km/h` },
    { icon: ThermometerWarmIcon, text: `Dew ${conditions.dewFactor}` },
  ];

  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground sm:text-sm">
      {items.map((item) => (
        <span key={item.text} className="inline-flex items-center gap-1.5">
          <HugeiconsIcon icon={item.icon} aria-hidden="true" className="size-3.5 shrink-0" />
          <span className={item.cap ? "capitalize" : undefined}>{item.text}</span>
        </span>
      ))}
    </div>
  );
}
