"use client";

import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, CheckmarkCircle02Icon, Clock01Icon, FlameIcon, Target02Icon, ZapIcon } from "@hugeicons/core-free-icons";
import { BUCKETS, getNextPredictableOver, type Bucket } from "@/lib/scoring";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FixedNumber } from "./fixed-number";

const BUCKET_ICONS: Record<Bucket, typeof ZapIcon> = { "0-5": ZapIcon, "6-10": Target02Icon, "11+": FlameIcon };

export function PredictionCard() {
  const { token, authStatus } = useAuthStore(useShallow((s) => ({ token: s.token, authStatus: s.authStatus })));
  const { latest, loading } = useMatchStore(useShallow((s) => ({ latest: s.balls.at(-1), loading: s.loading })));
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [pickedBucket, setPickedBucket] = useState<Bucket | null>(null);
  const [pendingBucket, setPendingBucket] = useState<Bucket | null>(null);
  const [msg, setMsg] = useState<{ text: string; isError?: boolean } | null>(null);

  const innings = latest?.innings ?? 1;
  const nextOver = getNextPredictableOver(latest?.score.legalBalls);
  const targetKey = `${latest?.cycle ?? 1}-${innings}-${nextOver}`;
  const isCheckingAuth = authStatus === "checking";
  const isLocked = pickedKey === targetKey || (latest?.score.legalBalls ?? 0) >= 120 || isCheckingAuth || loading;
  const activeValue = pickedKey === targetKey && pickedBucket ? [pickedBucket] : [];

  async function submitPick(bucket: Bucket) {
    if (!token) { setMsg({ text: "Log in to submit a pick", isError: true }); return; }
    setPendingBucket(bucket);
    setMsg(null);
    try {
      const res = await fetch("/api/matches/demo/predictions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ innings, over: nextOver, bucket }),
      });
      const data = await res.json();
      if (!res.ok) { setMsg({ text: data.error || "Could not place pick", isError: true }); return; }
      setPickedKey(targetKey);
      setPickedBucket(bucket);
      setMsg({ text: `Locked ${bucket} for Over ${nextOver}` });
    } catch {
      setMsg({ text: "Network error — please try again", isError: true });
    } finally {
      setPendingBucket(null);
    }
  }

  return (
    <Card aria-label="Predict the over">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HugeiconsIcon icon={Target02Icon} aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span>Predict Over <FixedNumber value={loading ? null : nextOver} chars={1} /></span>
        </CardTitle>
        <CardDescription>Pick runs before the over starts.</CardDescription>
        <CardAction>
          <Badge variant="outline"><HugeiconsIcon icon={Clock01Icon} data-icon="inline-start" aria-hidden="true" />Innings <FixedNumber value={loading ? null : innings} chars={1} /></Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ToggleGroup
          variant="outline" spacing={2} disabled={isLocked || pendingBucket !== null} value={activeValue}
          onValueChange={(vals) => { const next = vals[0] as Bucket | undefined; if (next && !isLocked && pendingBucket === null) void submitPick(next); }}
          className="grid w-full grid-cols-3"
        >
          {BUCKETS.map((b) => (
            <ToggleGroupItem key={b} value={b} className="h-10 w-full justify-center">
              {pendingBucket === b ? <Spinner data-icon="inline-start" /> : <HugeiconsIcon icon={BUCKET_ICONS[b]} data-icon="inline-start" aria-hidden="true" />}
              {b} runs
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {/* One reserved row for every status, so the leaderboard below never moves. */}
        <div className="flex h-10 items-center text-xs text-muted-foreground">
          {msg ? (
            <Alert variant={msg.isError ? "destructive" : "default"}>
              <HugeiconsIcon icon={msg.isError ? AlertCircleIcon : CheckmarkCircle02Icon} aria-hidden="true" />
              <AlertDescription aria-live="polite">{msg.text}</AlertDescription>
            </Alert>
          ) : isCheckingAuth ? (
            <div role="status" className="flex items-center gap-2"><Spinner /><span>Checking session…</span></div>
          ) : (
            "10 points for the right bucket, 3 for the one next to it."
          )}
        </div>
      </CardContent>
    </Card>
  );
}
