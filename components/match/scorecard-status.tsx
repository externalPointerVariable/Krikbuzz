import { HugeiconsIcon } from "@hugeicons/react";
import { Radio02Icon, WifiOff01Icon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";

export function ScorecardStatusBadge({ isOffline, status }: { isOffline: boolean; status: string }) {
  if (isOffline) {
    return (
      <Badge variant="secondary">
        <HugeiconsIcon icon={WifiOff01Icon} data-icon="inline-start" aria-hidden="true" />
        Offline (stale)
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
        Reconnecting…
      </Badge>
    );
  }
  return (
    <Badge variant="outline">
      <Spinner data-icon="inline-start" />
      Connecting…
    </Badge>
  );
}
