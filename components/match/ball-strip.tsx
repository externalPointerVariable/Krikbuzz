import { cn } from "cn";
import { Badge } from "@/components/ui/badge";

interface BallPillInput {
  seq: number;
  runs_bat: number;
  extra_runs: number;
  extra_type: string | null;
  wicket_type: string | null;
}

function pillStyle(b: BallPillInput): { label: string; variant: "default" | "secondary" | "destructive" | "outline"; cls?: string } {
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
  const recent = balls.slice(-10);
  if (recent.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <span className="mr-1 text-xs font-medium text-muted-foreground">Last 10 balls</span>
      {recent.map((b) => {
        const { label, variant, cls } = pillStyle(b);
        return (
          <Badge key={b.seq} variant={variant} className={cn("h-9 min-w-9 justify-center rounded-full px-2 font-bold tabular-nums", cls)}>
            {label}
          </Badge>
        );
      })}
    </div>
  );
}
