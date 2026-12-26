"use client";

import { useMatchStore } from "@/lib/stores/match-store";

export function CommentaryFeed() {
  const { balls, summary } = useMatchStore();
  const recent = [...balls].reverse().slice(0, 8);

  return (
    <section aria-label="Commentary" className="flex flex-col gap-4 rounded-[20px] border border-[#24314A] bg-[#131C2E] p-5 sm:p-6">
      <h2 className="text-lg font-semibold text-[#EEF2F8]">Commentary</h2>
      {summary && (
        <div className="rounded-xl border border-[#2C4563] bg-[#0B1220] p-4 text-sm">
          <p className="font-semibold text-[#C6F24E]">{summary.summary}</p>
          <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-[#AAB8CE]">
            {summary.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-col divide-y divide-[#24314A]">
        {recent.length === 0 ? (
          <p className="py-2 text-sm text-[#AAB8CE]">Waiting for deliveries...</p>
        ) : (
          recent.map((b) => (
            <div key={b.seq} className="flex items-start gap-3 py-2.5 text-sm">
              <span className="shrink-0 rounded-md bg-[#1B2740] px-2 py-0.5 font-mono text-xs font-semibold text-[#C6F24E]">
                #{b.seq}
              </span>
              <p className="text-[#EEF2F8]">
                {b.commentary || `${b.striker} vs ${b.bowler}: ${b.runs_bat + b.extra_runs} runs`}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
