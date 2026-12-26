interface BallPillInput {
  seq: number;
  runs_bat: number;
  extra_runs: number;
  extra_type: string | null;
  wicket_type: string | null;
}

function pillStyle(b: BallPillInput): { label: string; cls: string } {
  if (b.wicket_type) return { label: "W", cls: "bg-[#FF6B5E] text-[#1A0503]" };
  if (b.extra_type === "wide") return { label: `${b.extra_runs}wd`, cls: "bg-[#FFC857] text-[#1A0503]" };
  if (b.extra_type === "noball") return { label: `${b.runs_bat + b.extra_runs}nb`, cls: "bg-[#FFC857] text-[#1A0503]" };
  if (b.extra_type === "bye") return { label: `${b.extra_runs}b`, cls: "bg-[#24314A] text-[#EEF2F8]" };
  if (b.extra_type === "legbye") return { label: `${b.extra_runs}lb`, cls: "bg-[#24314A] text-[#EEF2F8]" };
  if (b.runs_bat === 6) return { label: "6", cls: "bg-[#C6F24E] text-[#0B1220]" };
  if (b.runs_bat === 4) return { label: "4", cls: "bg-[#2A9D8F] text-[#EEF2F8]" };
  return { label: String(b.runs_bat), cls: "bg-[#1B2740] text-[#EEF2F8] border border-[#2C4563]" };
}

export function BallStrip({ balls }: { balls: BallPillInput[] }) {
  const recent = balls.slice(-10);
  if (recent.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <span className="mr-1 text-xs font-medium text-[#AAB8CE]">Last 10 balls</span>
      {recent.map((b) => {
        const { label, cls } = pillStyle(b);
        return (
          <span
            key={b.seq}
            className={`inline-flex h-9 min-w-9 items-center justify-center rounded-full px-2 text-xs font-bold ${cls}`}
          >
            {label}
          </span>
        );
      })}
    </div>
  );
}
