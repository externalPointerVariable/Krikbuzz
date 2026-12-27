"use client";

import Link from "next/link";
import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CricketBatIcon,
  Login01Icon,
  Logout01Icon,
  ShieldKeyIcon,
  UserAdd01Icon,
  UserIcon,
} from "@hugeicons/core-free-icons";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

export function MatchHeader() {
  const { user, authStatus, clearAuth } = useAuthStore(
    useShallow((s) => ({ user: s.user, authStatus: s.authStatus, clearAuth: s.clearAuth })),
  );

  return (
    <header className="w-full bg-background/90 backdrop-blur">
      <nav aria-label="Primary" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-condensed text-xl min-[360px]:text-2xl font-bold tracking-wide text-foreground sm:text-3xl">
          <HugeiconsIcon icon={CricketBatIcon} aria-hidden="true" className="size-6 shrink-0 text-primary" />
          <span>KRIKBUZZ <span className="text-primary">LIVE</span></span>
        </Link>
        <div className="flex min-w-0 items-center">
          {authStatus === "checking" ? (
            <div role="status" aria-live="polite" className="flex items-center gap-2 text-xs text-muted-foreground">
              <Spinner />
              <span className="max-sm:sr-only">Checking session…</span>
            </div>
          ) : authStatus === "authenticated" && user ? (
            <div className="flex min-w-0 items-center gap-2.5 text-sm">
              <span className="flex min-w-0 items-center gap-1.5 text-foreground">
                <HugeiconsIcon icon={UserIcon} aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                <span className="truncate">{user.name}</span>
              </span>
              <Badge variant="secondary" className="max-sm:hidden">
                <HugeiconsIcon icon={user.role === "admin" ? ShieldKeyIcon : UserIcon} data-icon="inline-start" aria-hidden="true" />
                {user.role === "admin" ? "Admin" : "Fan"}
              </Badge>
              <Button size="sm" variant="outline" onClick={clearAuth}>
                <HugeiconsIcon icon={Logout01Icon} data-icon="inline-start" aria-hidden="true" />
                <span className="max-sm:sr-only">Log out</span>
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className={buttonVariants({ variant: "outline", size: "sm" })}>
                <HugeiconsIcon icon={Login01Icon} data-icon="inline-start" aria-hidden="true" className="max-sm:hidden" />
                Log in
              </Link>
              <Link href="/signup" className={buttonVariants({ size: "sm" })}>
                <HugeiconsIcon icon={UserAdd01Icon} data-icon="inline-start" aria-hidden="true" className="max-sm:hidden" />
                Sign up
              </Link>
            </div>
          )}
        </div>
      </nav>
      <Separator />
    </header>
  );
}
