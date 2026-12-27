"use client";

import type { ReactNode } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon } from "@hugeicons/core-free-icons";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function PanelBoundary({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ErrorBoundary
      fallbackRender={({ resetErrorBoundary }) => (
        <Alert variant="destructive">
          <HugeiconsIcon icon={AlertCircleIcon} />
          <AlertTitle>{label} unavailable</AlertTitle>
          <AlertDescription>Something went wrong rendering this section.</AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={resetErrorBoundary}>Retry</Button>
          </AlertAction>
        </Alert>
      )}
    >
      {children}
    </ErrorBoundary>
  );
}
