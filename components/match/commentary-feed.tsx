"use client";

import { useMatchStore } from "@/lib/stores/match-store";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function CommentaryFeed() {
  const { balls, summary } = useMatchStore();
  const recent = [...balls].reverse().slice(0, 6);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Commentary &amp; Summary</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-sm">
        {summary && (
          <div className="rounded-lg border p-2.5 text-xs">
            <p className="font-medium">{summary.summary}</p>
            <ul className="mt-1 list-disc pl-4 text-muted-foreground">
              {summary.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>
        )}
        {recent.length === 0 ? (
          <p className="text-xs text-muted-foreground">Waiting for deliveries...</p>
        ) : (
          recent.map((b) => (
            <p key={b.seq} className="text-xs text-muted-foreground">
              <span className="font-medium text-foreground">#{b.seq} </span>
              {b.commentary || `${b.striker} vs ${b.bowler}: ${b.runs_bat + b.extra_runs} runs`}
            </p>
          ))
        )}
      </CardContent>
    </Card>
  );
}
