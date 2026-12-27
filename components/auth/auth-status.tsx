"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, Logout01Icon, UserIcon } from "@hugeicons/core-free-icons";
import type { AuthUser } from "@/lib/auth/jwt";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

export function AuthCheckingCard() {
  return (
    <Card className="w-full max-w-sm">
      <CardContent role="status" className="flex items-center justify-center gap-2.5 py-10 text-sm text-muted-foreground">
        <Spinner />
        <span>Checking session…</span>
      </CardContent>
    </Card>
  );
}

export function AlreadySignedInCard({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HugeiconsIcon icon={UserIcon} aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span>Already signed in</span>
        </CardTitle>
        <CardDescription>Signed in as {user.name} ({user.email}).</CardDescription>
      </CardHeader>
      <CardFooter className="gap-2 bg-transparent">
        <Link href="/" className={buttonVariants({ size: "sm" })}>
          <HugeiconsIcon icon={ArrowLeft01Icon} data-icon="inline-start" aria-hidden="true" />
          Back to match
        </Link>
        <Button size="sm" variant="outline" onClick={onLogout}>
          <HugeiconsIcon icon={Logout01Icon} data-icon="inline-start" aria-hidden="true" />
          Log out
        </Button>
      </CardFooter>
    </Card>
  );
}
