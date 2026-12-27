"use client";

import { Fragment } from "react";
import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { useMatchWs } from "@/lib/hooks/use-match-ws";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BallStrip } from "./ball-strip";
import { ScorecardConditions } from "./scorecard-meta";
import { ScorecardPlayers } from "./scorecard-players";
import { ScorecardScore } from "./scorecard-score";
import { ScorecardStatusBadge } from "./scorecard-status";
import { SimControls } from "./sim-controls";
import { TeamFlag } from "./team-flag";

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
  const [teams, event] = (title ?? "Live match").split(" · ");
  const reqRr = s?.target && s.legalBalls < 120 ? (((s.target - s.runs) * 6) / (120 - s.legalBalls)).toFixed(2) : null;

  return (
    <Card className="flex h-full flex-col bg-linear-to-b from-surface-elevated to-card **:data-[slot=skeleton]:bg-foreground/10">
      <CardHeader>
        {/* Below sm the event name always takes the second line, so title length never changes the height. */}
        <CardTitle className="text-lg max-sm:min-h-[2lh] sm:text-2xl">
          {loading ? <><Skeleton className="inline-block h-4 w-48 max-w-full align-middle" />&#8203;</> : (
            <span className="inline-flex flex-wrap items-center gap-x-1.5 sm:gap-x-2">
              {teams.split(" vs ").map((team, i) => (
                <Fragment key={team}>
                  {i > 0 && <span className="text-muted-foreground">vs</span>}
                  <span className="inline-flex items-center gap-1 sm:gap-1.5"><TeamFlag team={team} />{team}</span>
                </Fragment>
              ))}
            </span>
          )}
          {event && <><span className="max-sm:hidden"> · </span><span className="max-sm:block">{event}</span></>}
        </CardTitle>
        <ScorecardConditions conditions={conditions} />
        <CardAction className="flex min-w-14 justify-end"><ScorecardStatusBadge isOffline={isOffline} status={status} /></CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-5">
        <div className="flex flex-col gap-5">
          {loading && <span role="status" className="sr-only">Loading live scorecard…</span>}
          {error && !latest && (
            <Alert variant="destructive">
              <HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" />
              <AlertTitle>Feed unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <ScorecardScore
            loading={loading}
            innings={latest?.innings ?? 1}
            runs={s?.runs ?? 0}
            wickets={s?.wickets ?? 0}
            legalBalls={s?.legalBalls ?? 0}
            runRate={s?.runRate ?? 0}
            target={s?.target ?? null}
            reqRr={reqRr}
          />
          <ScorecardPlayers balls={balls} loading={loading} />
        </div>
        <div className="flex flex-col gap-3">
          <BallStrip balls={balls} />
          {authStatus === "authenticated" && role === "admin" && token && <SimControls token={token} />}
        </div>
      </CardContent>
    </Card>
  );
}
