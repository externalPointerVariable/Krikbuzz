"use client";

import { MatchHeader } from "@/components/match/match-header";
import { Scorecard } from "@/components/match/scorecard";
import { CommentaryFeed } from "@/components/match/commentary-feed";
import { AskBox } from "@/components/match/ask-box";
import { PredictionCard } from "@/components/match/prediction-card";
import { LeaderboardCard } from "@/components/match/leaderboard-card";
import { ChatPanel } from "@/components/match/chat-panel";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-[#0B1220] text-[#EEF2F8]">
      <MatchHeader />
      <main className="mx-auto grid w-full max-w-[1376px] grid-cols-1 items-start gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Scorecard />
          <CommentaryFeed />
        </div>
        <aside className="flex flex-col gap-6">
          <PredictionCard />
          <LeaderboardCard />
          <ChatPanel />
        </aside>
      </main>
      <AskBox />
    </div>
  );
}
