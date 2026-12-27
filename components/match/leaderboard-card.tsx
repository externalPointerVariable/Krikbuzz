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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FixedNumber } from "./fixed-number";

interface LeaderRow { user_id: string; name: string; total_points: number; exact_picks: number; }

export function LeaderboardCard() {
  const [rows, setRows] = useState<LeaderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Points only change when an over is scored, so refetch per completed over, not per ball.
  const overKey = useMatchStore((s) => {
    const b = s.balls.at(-1);
    return b ? `${b.cycle}-${b.innings}-${Math.floor(b.score.legalBalls / 6)}` : "";
  });

  useEffect(() => {
    let active = true;
    fetch("/api/matches/demo/leaderboard")
      .then((r) => { if (!r.ok) throw new Error("Failed"); return r.json(); })
      .then((d) => { if (active) { setRows(Array.isArray(d?.leaderboard) ? d.leaderboard : []); setError(null); } })
      .catch(() => { if (active) setError("Could not refresh leaderboard"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [overKey]);

  return (
    <Card aria-label="Leaderboard" className="flex h-64 flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HugeiconsIcon icon={TrophyIcon} aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span>Leaderboard</span>
        </CardTitle>
        <CardAction>
          <Badge variant="outline">
            <HugeiconsIcon icon={UserIcon} data-icon="inline-start" aria-hidden="true" />
            <FixedNumber value={loading ? null : rows.length} chars={2} /> fans
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex min-h-0 flex-1 flex-col">
        {error && rows.length === 0 ? (
          <Alert variant="destructive"><HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" /><AlertDescription>{error}</AlertDescription></Alert>
        ) : !loading && rows.length === 0 ? (
          <Empty className="flex-1 py-6">
            <EmptyHeader>
              <EmptyMedia variant="icon"><HugeiconsIcon icon={Award01Icon} aria-hidden="true" /></EmptyMedia>
              <EmptyTitle>No scores yet</EmptyTitle>
              <EmptyDescription>Points appear once an over completes.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div tabIndex={0} role="region" aria-label="Leaderboard standings" className="min-h-0 flex-1 overflow-y-auto *:data-[slot=table-container]:overflow-visible">
            {loading && <span role="status" className="sr-only">Loading leaderboard…</span>}
            <Table className="table-fixed">
              <TableHeader className="sticky top-0 z-10 bg-card">
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Fan</TableHead>
                  <TableHead className="w-16 text-right">Pts</TableHead>
                  <TableHead className="w-16 text-right">Exact</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && Array.from({ length: 4 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={4}><Skeleton className="h-5 w-full" /></TableCell>
                  </TableRow>
                ))}
                {rows.map((r, idx) => (
                  <TableRow key={r.user_id}>
                    <TableCell className="font-mono font-semibold text-primary tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        {idx < 3 && <HugeiconsIcon icon={Award01Icon} aria-hidden="true" className="size-3.5 shrink-0" />}
                        {idx + 1}
                      </span>
                    </TableCell>
                    <TableCell className="truncate">{r.name}</TableCell>
                    <TableCell className="text-right font-mono font-semibold tabular-nums">{r.total_points}</TableCell>
                    <TableCell className="text-right font-mono text-muted-foreground tabular-nums">{r.exact_picks}</TableCell>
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
