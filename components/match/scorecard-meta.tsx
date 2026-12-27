import { cn } from "cn";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CricketBatIcon,
  DropletIcon,
  FastWindIcon,
  Location01Icon,
  ThermometerWarmIcon,
} from "@hugeicons/core-free-icons";
import type { MatchConditions } from "@/lib/cricket/conditions";
import { Skeleton } from "@/components/ui/skeleton";

/** `null` renders placeholders in the same grid, so arriving conditions move nothing. */
export function ScorecardConditions({ conditions }: { conditions: MatchConditions | null }) {
  const items = [
    { icon: Location01Icon, text: conditions && `${conditions.stadium.name}, ${conditions.stadium.country}`, cls: "col-span-2" },
    { icon: CricketBatIcon, text: conditions && `${conditions.stadium.pitch_type} pitch`, cls: "capitalize" },
    { icon: DropletIcon, text: conditions && `Humidity ${conditions.humidityPct}%` },
    { icon: FastWindIcon, text: conditions && `Wind ${conditions.windSpeedKmh} km/h` },
    { icon: ThermometerWarmIcon, text: conditions && `Dew ${conditions.dewFactor}` },
  ];

  return (
    <div className="col-span-full row-start-2 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-muted-foreground sm:flex sm:text-sm">
      {items.map((item, idx) => (
        <span key={idx} className={cn("inline-flex min-w-0 items-center gap-1.5", idx > 0 && "sm:shrink-0", item.cls)}>
          <HugeiconsIcon icon={item.icon} aria-hidden="true" className="size-3.5 shrink-0" />
          {item.text ? <span className="truncate">{item.text}</span> : <><Skeleton className="h-3 w-20" />&#8203;</>}
        </span>
      ))}
    </div>
  );
}
