"use client";

import Link from "next/link";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";

export function MatchHeader() {
  const { user, clearAuth } = useAuthStore();

  return (
    <header className="w-full border-b border-[#24314A] bg-[#0B1220]/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1376px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
        <Link href="/" className="font-[family-name:var(--font-condensed)] text-2xl font-bold tracking-wide text-[#EEF2F8] sm:text-3xl">
          KRIKBUZZ <span className="text-[#C6F24E]">LIVE</span>
        </Link>
        {user ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-[#EEF2F8]">{user.name}</span>
            <span className="rounded-full bg-[#24314A] px-3 py-1 text-xs font-semibold uppercase text-[#C6F24E]">
              {user.role}
            </span>
            <Button size="sm" variant="outline" className="border-[#2C4563] bg-transparent text-[#EEF2F8] hover:bg-[#1B2740]" onClick={clearAuth}>
              Log out
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button size="sm" variant="outline" className="border-[#2C4563] bg-transparent text-[#EEF2F8] hover:bg-[#1B2740]">
                Log in
              </Button>
            </Link>
            <Link href="/signup">
              <Button size="sm" className="bg-[#C6F24E] font-semibold text-[#0B1220] hover:bg-[#d4f76f]">
                Sign up
              </Button>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
