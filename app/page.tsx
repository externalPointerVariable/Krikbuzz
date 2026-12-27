"use client";

import { useState } from "react";
import { cn } from "cn";
import { MatchHeader } from "@/components/match/match-header";
import { MobileNav, type MobileTab } from "@/components/match/mobile-nav";
import { Scorecard } from "@/components/match/scorecard";
import { CommentaryFeed } from "@/components/match/commentary-feed";
import { AskBox } from "@/components/match/ask-box";
import { PredictionCard } from "@/components/match/prediction-card";
import { LeaderboardCard } from "@/components/match/leaderboard-card";
import { ChatPanel } from "@/components/match/chat-panel";
import { PanelBoundary } from "@/components/match/panel-boundary";

export default function Home() {
  const [mobileTab, setMobileTab] = useState<MobileTab>("live");

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to match centre
      </a>
      <MatchHeader />
      <main
        id="main-content"
        className="mx-auto grid w-full max-w-7xl grid-cols-1 items-stretch gap-5 px-4 pt-6 pb-24 sm:px-8 lg:grid-cols-3 lg:pb-6"
      >
        <div className={cn("min-w-0 lg:col-span-2 lg:block", mobileTab !== "live" && "hidden")}>
          <PanelBoundary label="Scorecard"><Scorecard /></PanelBoundary>
        </div>
        <div className={cn("flex h-full flex-col gap-5 lg:flex", mobileTab !== "predict" && "hidden")}>
          <PanelBoundary label="Predictions"><PredictionCard /></PanelBoundary>
          <PanelBoundary label="Leaderboard"><LeaderboardCard /></PanelBoundary>
        </div>
        <div className={cn("min-w-0 lg:col-span-2 lg:block", mobileTab !== "live" && "hidden")}>
          <PanelBoundary label="Commentary"><CommentaryFeed /></PanelBoundary>
        </div>
        <div className={cn("min-w-0 lg:block", mobileTab !== "chat" && "hidden")}>
          <PanelBoundary label="Live Chat"><ChatPanel /></PanelBoundary>
        </div>
      </main>
      <PanelBoundary label="Match AI"><AskBox /></PanelBoundary>
      <MobileNav active={mobileTab} onChange={setMobileTab} />
    </div>
  );
}
