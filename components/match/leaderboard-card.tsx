"use client";

import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, Award01Icon, TrophyIcon, UserIcon } from "@hugeicons/core-free-icons";
import { useMatchStore } from "@/lib/stores/match-store";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface LeaderRow { user_id: string; name: string; total_points: number; exact_picks: number; }

export function LeaderboardCard() {
  const balls = useMatchStore((s) => s.balls);
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latestLegal = balls[balls.length - 1]?.score.legalBalls ?? 0;

  useEffect(() => {
    let active = true;
    fetch("/api/matches/demo/leaderboard")
      .then((r) => { if (!r.ok) throw new Error("Failed"); return r.json(); })
      .then((d) => { if (active) { setRows(Array.isArray(d?.leaderboard) ? d.leaderboard : []); setError(null); } })
      .catch(() => { if (active) setError("Could not refresh leaderboard"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [latestLegal]);

  return (
    <Card aria-label="Leaderboard" className="flex flex-1 flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HugeiconsIcon icon={TrophyIcon} aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span>Leaderboard</span>
        </CardTitle>
        <CardAction>
          <Badge variant="outline">
            <HugeiconsIcon icon={UserIcon} data-icon="inline-start" aria-hidden="true" />
            {rows.length} fans
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        {loading ? (
          <div className="flex flex-1 flex-col justify-center gap-2 py-2">
            <div role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Spinner /><span>Loading leaderboard…</span></div>
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : error && rows.length === 0 ? (
          <Alert variant="destructive"><HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" /><AlertDescription>{error}</AlertDescription></Alert>
        ) : rows.length === 0 ? (
          <Empty className="flex-1 py-6">
            <EmptyHeader>
              <EmptyMedia variant="icon"><HugeiconsIcon icon={Award01Icon} aria-hidden="true" /></EmptyMedia>
              <EmptyTitle>No scores yet</EmptyTitle>
              <EmptyDescription>Points appear once an over completes.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="max-h-56 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">#</TableHead>
                  <TableHead>Fan</TableHead>
                  <TableHead className="text-right">Pts</TableHead>
                  <TableHead className="text-right">Exact</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r, idx) => (
                  <TableRow key={r.user_id}>
                    <TableCell className="font-semibold text-primary tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        {idx < 3 && <HugeiconsIcon icon={Award01Icon} aria-hidden="true" className="size-3.5 shrink-0" />}
                        {idx + 1}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-32 truncate">{r.name}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{r.total_points}</TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">{r.exact_picks}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
