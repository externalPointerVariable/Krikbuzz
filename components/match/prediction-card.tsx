"use client";

import { useState } from "react";
import { BUCKETS, type Bucket } from "@/lib/scoring";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Button } from "@/components/ui/button";

export function PredictionCard() {
  const { token } = useAuthStore();
  const balls = useMatchStore((s) => s.balls);
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [pickedBucket, setPickedBucket] = useState<Bucket | null>(null);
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
    setPickedBucket(bucket);
    setMsg(`Locked ${bucket} for Over ${nextOver}`);
  }

  return (
    <section aria-label="Predict the over" className="flex flex-col gap-3 rounded-[20px] border border-[#24314A] bg-[#131C2E] p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Predict Over {nextOver}</h2>
        <span className="text-xs text-[#AAB8CE]">Innings {innings}</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {BUCKETS.map((b) => {
          const active = isLocked && pickedBucket === b;
          return (
            <Button
              key={b}
              variant="outline"
              disabled={isLocked}
              onClick={() => submitPick(b)}
              className={
                active
                  ? "border-[#C6F24E] bg-[#C6F24E] font-bold text-[#0B1220]"
                  : "border-[#2C4563] bg-[#0B1220] text-[#EEF2F8] hover:border-[#C6F24E] hover:bg-[#1B2740]"
              }
            >
              {b} runs
            </Button>
          );
        })}
      </div>
      {msg && <p className="text-xs text-[#C6F24E]">{msg}</p>}
    </section>
  );
}
