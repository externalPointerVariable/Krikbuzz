"use client";

import { Fragment } from "react";
import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import { Comment01Icon, CricketBatIcon, SparklesIcon } from "@hugeicons/core-free-icons";
import { useMatchStore } from "@/lib/stores/match-store";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

export function CommentaryFeed() {
  const { balls, summary } = useMatchStore(
    useShallow((s) => ({ balls: s.balls, summary: s.summary })),
  );
  const recent = [...balls].reverse().slice(0, 8);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HugeiconsIcon icon={Comment01Icon} aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span>Commentary</span>
        </CardTitle>
        <CardAction>
          <Badge variant="outline">
            <HugeiconsIcon icon={CricketBatIcon} data-icon="inline-start" aria-hidden="true" />
            {recent.length} recent
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {summary && (
          <Alert>
            <HugeiconsIcon icon={SparklesIcon} aria-hidden="true" />
            <AlertTitle className="text-primary">{summary.summary}</AlertTitle>
            <AlertDescription>
              <ul className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-xs">
                {summary.highlights.map((h) => (<li key={h}>{h}</li>))}
              </ul>
            </AlertDescription>
          </Alert>
        )}
        <div className="flex h-72 flex-col overflow-y-auto">
          {recent.length === 0 ? (
            <Empty className="flex-1 py-6">
              <EmptyHeader>
                <EmptyMedia variant="icon"><Spinner /></EmptyMedia>
                <EmptyTitle>Waiting for next delivery…</EmptyTitle>
                <EmptyDescription>Live ball-by-ball commentary will appear here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="flex flex-col">
              {recent.map((b, idx) => (
                <Fragment key={b.seq}>
                  {idx > 0 && <Separator />}
                  <div className="flex items-start gap-3 py-2.5 text-sm">
                    <Badge variant="secondary" className="shrink-0 font-mono tabular-nums">
                      #{b.seq}
                    </Badge>
                    <p className="min-w-0 text-foreground">
                      {b.commentary || `${b.striker} vs ${b.bowler}: ${b.runs_bat + b.extra_runs} runs`}
                    </p>
                  </div>
                </Fragment>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
