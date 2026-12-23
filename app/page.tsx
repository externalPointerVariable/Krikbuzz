"use client";

import Link from "next/link";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Scorecard } from "@/components/match/scorecard";
import { CommentaryFeed } from "@/components/match/commentary-feed";
import { AskBox } from "@/components/match/ask-box";
import { PredictionCard } from "@/components/match/prediction-card";
import { LeaderboardCard } from "@/components/match/leaderboard-card";
import { ChatPanel } from "@/components/match/chat-panel";

export default function Home() {
  const { user, clearAuth } = useAuthStore();

  return (
    <main className="flex flex-1 flex-col items-center gap-4 px-3 py-4 sm:p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Krikbuzz Live</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {user ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">
                {user.name} ({user.role})
              </span>
              <Button size="sm" variant="outline" onClick={clearAuth}>
                Log out
              </Button>
            </div>
          ) : (
            <div className="flex gap-3">
              <Link href="/login" className="flex-1">
                <Button className="w-full">Log in</Button>
              </Link>
              <Link href="/signup" className="flex-1">
                <Button variant="outline" className="w-full">Sign up</Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
      <Scorecard />
      <CommentaryFeed />
      <AskBox />
      <PredictionCard />
      <LeaderboardCard />
      <ChatPanel />
    </main>
  );
}
