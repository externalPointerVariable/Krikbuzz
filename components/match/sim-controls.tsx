"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  AlertCircleIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  RotateClockwiseIcon,
} from "@hugeicons/core-free-icons";
import { useMatchStore } from "@/lib/stores/match-store";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Spinner } from "@/components/ui/spinner";

type SimAction = "start" | "pause" | "step" | "reset";
const ACTIONS: Array<{ id: SimAction; icon: typeof PlayIcon }> = [
  { id: "start", icon: PlayIcon },
  { id: "pause", icon: PauseIcon },
  { id: "step", icon: NextIcon },
  { id: "reset", icon: RotateClockwiseIcon },
];

export function SimControls({ token }: { token: string }) {
  const [busy, setBusy] = useState<SimAction | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function runAction(action: SimAction) {
    setBusy(action);
    setErr(null);
    try {
      const res = await fetch("/api/matches/demo/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setErr(data.error || "Action failed");
        return;
      }
      const since = useMatchStore.getState().lastSeq;
      const bRes = await fetch(`/api/matches/demo/balls?since=${since}`);
      if (bRes.ok) {
        for (const b of (await bRes.json()).balls || []) useMatchStore.getState().applyBall(b);
      }
    } catch {
      setErr("Network error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-2 pt-1">
      <ButtonGroup>
        {ACTIONS.map((act) => (
          <Button
            key={act.id}
            size="sm"
            variant="outline"
            disabled={busy !== null}
            onClick={() => void runAction(act.id)}
            className="capitalize"
          >
            {busy === act.id ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <HugeiconsIcon icon={act.icon} data-icon="inline-start" aria-hidden="true" />
            )}
            {act.id}
          </Button>
        ))}
      </ButtonGroup>
      {err && (
        <Alert variant="destructive">
          <HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" />
          <AlertDescription>{err}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
