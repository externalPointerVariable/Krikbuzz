"use client";

import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { computeInningsStats } from "@/lib/cricket/stats";
import { useMatchWs } from "@/lib/hooks/use-match-ws";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { BallStrip } from "./ball-strip";
import { ScorecardConditions } from "./scorecard-meta";
import { ScorecardPlayers } from "./scorecard-players";
import { ScorecardScore } from "./scorecard-score";
import { ScorecardStatusBadge } from "./scorecard-status";
import { SimControls } from "./sim-controls";

export function Scorecard() {
  useMatchWs("demo");
  const { token, role, authStatus } = useAuthStore(
    useShallow((s) => ({ token: s.token, role: s.user?.role, authStatus: s.authStatus })),
  );
  const { title, conditions, balls, status, loading, error, isOffline } = useMatchStore(
    useShallow((s) => ({
      title: s.title, conditions: s.conditions, balls: s.balls,
      status: s.status, loading: s.loading, error: s.error, isOffline: s.isOffline,
    })),
  );

  const latest = balls[balls.length - 1];
  const s = latest?.score;
  const stats = latest ? computeInningsStats(balls, latest.innings, latest.cycle) : null;
  const reqRr = s?.target && s.legalBalls < 120 ? (((s.target - s.runs) * 6) / (120 - s.legalBalls)).toFixed(2) : null;

  return (
    <Card className="flex h-full flex-col bg-linear-to-b from-surface-elevated to-card">
      <CardHeader>
        <CardTitle className="text-balance text-lg sm:text-xl">{title}</CardTitle>
        {conditions && <ScorecardConditions conditions={conditions} />}
        <CardAction><ScorecardStatusBadge isOffline={isOffline} status={status} /></CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-5">
        <div className="flex flex-col gap-5">
          {loading && !latest && (
            <div className="flex flex-col gap-2.5">
              <div role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <Spinner /><span>Loading live scorecard…</span>
              </div>
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          )}
          {error && !latest && (
            <Alert variant="destructive">
              <HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" />
              <AlertTitle>Feed unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <ScorecardScore
            innings={latest?.innings ?? 1}
            runs={s?.runs ?? 0}
            wickets={s?.wickets ?? 0}
            legalBalls={s?.legalBalls ?? 0}
            runRate={s?.runRate ?? 0}
            target={s?.target ?? null}
            reqRr={reqRr}
          />
          {latest && stats && (
            <ScorecardPlayers
              striker={latest.striker} nonStriker={latest.non_striker} bowler={latest.bowler}
              strikerStat={stats.batters[latest.striker] ?? null}
              nonStrikerStat={stats.batters[latest.non_striker] ?? null}
              bowlerStat={stats.bowlers[latest.bowler] ?? null}
            />
          )}
        </div>
        <div className="flex flex-col gap-3">
          <BallStrip balls={balls} />
          {authStatus === "authenticated" && role === "admin" && token && <SimControls token={token} />}
        </div>
      </CardContent>
    </Card>
  );
}
