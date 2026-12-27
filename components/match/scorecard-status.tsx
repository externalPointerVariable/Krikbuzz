import { HugeiconsIcon } from "@hugeicons/react";
import { Radio02Icon, WifiOff01Icon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";

/** Below `sm` only LIVE shows its text, so a status change never re-wraps the match title. */
export function ScorecardStatusBadge({ isOffline, status }: { isOffline: boolean; status: string }) {
  if (isOffline) {
    return (
      <Badge variant="secondary">
        <HugeiconsIcon icon={WifiOff01Icon} data-icon="inline-start" aria-hidden="true" />
        <span className="max-sm:sr-only">Offline (stale)</span>
      </Badge>
    );
  }
  if (status === "live") {
    return (
      <Badge variant="destructive">
        <HugeiconsIcon icon={Radio02Icon} data-icon="inline-start" aria-hidden="true" />
        LIVE
      </Badge>
    );
  }
  if (status === "reconnecting") {
    return (
      <Badge variant="secondary" className="bg-warning text-warning-foreground">
        <Spinner data-icon="inline-start" />
        <span className="max-sm:sr-only">Reconnecting…</span>
      </Badge>
    );
  }
  return (
    <Badge variant="outline">
      <Spinner data-icon="inline-start" />
      <span className="max-sm:sr-only">Connecting…</span>
    </Badge>
  );
}
