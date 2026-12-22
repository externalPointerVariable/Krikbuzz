interface BallPillInput {
  seq: number;
  runs_bat: number;
  extra_runs: number;
  extra_type: string | null;
  wicket_type: string | null;
}

function labelForBall(b: BallPillInput): string {
  if (b.wicket_type) return "W";
  if (b.extra_type === "wide") return `${b.extra_runs}wd`;
  if (b.extra_type === "noball") return `${b.runs_bat + b.extra_runs}nb`;
  if (b.extra_type === "bye") return `${b.extra_runs}b`;
  if (b.extra_type === "legbye") return `${b.extra_runs}lb`;
  return String(b.runs_bat);
}

export function BallStrip({ balls }: { balls: BallPillInput[] }) {
  const recent = balls.slice(-10);
  if (recent.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5 pt-1">
      {recent.map((b) => (
        <span
          key={b.seq}
          className="inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1.5 text-xs font-medium"
        >
          {labelForBall(b)}
        </span>
      ))}
    </div>
  );
}
