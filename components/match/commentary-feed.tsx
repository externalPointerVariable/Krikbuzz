"use client";

import { Fragment } from "react";
import { cn } from "cn";
import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import { Comment01Icon, CricketBatIcon, SparklesIcon } from "@hugeicons/core-free-icons";
import { useMatchStore } from "@/lib/stores/match-store";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { FixedNumber } from "./fixed-number";

export function CommentaryFeed() {
  const { balls, summary, loading } = useMatchStore(
    useShallow((s) => ({ balls: s.balls, summary: s.summary, loading: s.loading })),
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
            <FixedNumber value={loading ? null : recent.length} chars={1} /> recent
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {/* Always present at a fixed height: a summary arriving mid-match must not push the feed. */}
        <Alert className="h-36 content-start overflow-y-auto sm:h-20">
          <HugeiconsIcon icon={SparklesIcon} aria-hidden="true" />
          <AlertTitle className={cn("font-commentary", summary ? "text-primary" : "text-muted-foreground")}>
            {loading ? <Skeleton className="my-1 h-3 w-3/4" /> : (summary?.summary ?? "The innings summary appears here when an innings ends.")}
          </AlertTitle>
          <AlertDescription>
            {loading ? <Skeleton className="mt-2 h-3 w-1/2" /> : (
              <ul className="mt-1 flex flex-wrap gap-x-6 gap-y-1 text-xs">
                {summary?.highlights.map((h) => (<li key={h}>{h}</li>))}
              </ul>
            )}
          </AlertDescription>
        </Alert>
        <div className="flex h-72 flex-col overflow-y-auto">
          {loading ? (
            <div role="status" className="flex flex-col">
              <span className="sr-only">Loading commentary…</span>
              {Array.from({ length: 7 }, (_, i) => (
                <div key={i} className="flex h-[41px] shrink-0 items-center gap-3 border-b">
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="h-3.5 w-2/3" />
                </div>
              ))}
            </div>
          ) : recent.length === 0 ? (
            <Empty className="flex-1 py-6">
              <EmptyHeader>
                <EmptyMedia variant="icon"><HugeiconsIcon icon={Comment01Icon} aria-hidden="true" /></EmptyMedia>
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
                    <p className="min-w-0 font-commentary text-[0.9375rem] leading-5 text-foreground">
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
