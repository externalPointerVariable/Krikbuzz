"use client";

import { useState } from "react";
import { BUCKETS, type Bucket } from "@/lib/scoring";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function PredictionCard() {
  const { token } = useAuthStore();
  const balls = useMatchStore((s) => s.balls);
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const latest = balls[balls.length - 1];
  const innings = latest?.innings ?? 1;
  const currentOver = latest ? Math.floor(latest.score.legalBalls / 6) + 1 : 1;
  const nextOver = Math.min(20, latest ? currentOver + 1 : 1);
  const targetKey = `${innings}-${nextOver}`;
  const isLocked = pickedKey === targetKey;

  async function submitPick(bucket: Bucket) {
    if (!token) {
      setMsg("Log in to submit a pick");
      return;
    }
    setMsg(null);
    const res = await fetch("/api/matches/demo/predictions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ innings, over: nextOver, bucket }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Could not place pick");
      return;
    }
    setPickedKey(targetKey);
    setMsg(`Locked ${bucket} for Over ${nextOver}`);
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Predict Over {nextOver} (Inn {innings})</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex gap-2">
          {BUCKETS.map((b) => (
            <Button key={b} variant="outline" className="flex-1" disabled={isLocked} onClick={() => submitPick(b)}>
              {b} runs
            </Button>
          ))}
        </div>
        {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
      </CardContent>
    </Card>
  );
}
