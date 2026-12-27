import { cn } from "cn";
import { Badge } from "@/components/ui/badge";

interface BallPillInput {
  seq: number;
  runs_bat: number;
  extra_runs: number;
  extra_type: string | null;
  wicket_type: string | null;
}

interface Pill {
  label: string;
  variant: "default" | "secondary" | "destructive" | "outline";
  cls?: string;
}

const SLOTS = 10;
const EMPTY_PILL: Pill = { label: "", variant: "outline", cls: "opacity-40" };

function pillStyle(b: BallPillInput): Pill {
  if (b.wicket_type) return { label: "W", variant: "destructive" };
  if (b.extra_type === "wide") return { label: `${b.extra_runs}wd`, variant: "secondary", cls: "bg-warning text-warning-foreground" };
  if (b.extra_type === "noball") return { label: `${b.runs_bat + b.extra_runs}nb`, variant: "secondary", cls: "bg-warning text-warning-foreground" };
  if (b.extra_type === "bye") return { label: `${b.extra_runs}b`, variant: "secondary" };
  if (b.extra_type === "legbye") return { label: `${b.extra_runs}lb`, variant: "secondary" };
  if (b.runs_bat === 6) return { label: "6", variant: "default" };
  if (b.runs_bat === 4) return { label: "4", variant: "secondary", cls: "bg-success text-success-foreground" };
  return { label: String(b.runs_bat), variant: "outline" };
}

export function BallStrip({ balls }: { balls: BallPillInput[] }) {
  const recent = balls.slice(-SLOTS);
  return (
    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
      <span className="mr-1 text-xs font-medium text-muted-foreground">Last {SLOTS} balls</span>
      <div className="grid grid-cols-10 gap-1 sm:gap-2">
        {/* Fixed slots keyed by position: a new ball repaints them instead of sliding the row. */}
        {Array.from({ length: SLOTS }, (_, slot) => {
          const ball = recent[slot];
          const { label, variant, cls } = ball ? pillStyle(ball) : EMPTY_PILL;
          return (
            <Badge key={slot} variant={variant} className={cn("h-7 w-full rounded-full px-0 font-bold tabular-nums sm:h-9 sm:w-10", cls)}>
              {label}
            </Badge>
          );
        })}
      </div>
    </div>
  );
}
