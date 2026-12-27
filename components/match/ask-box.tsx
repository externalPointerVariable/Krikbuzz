"use client";

import { useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import { SparklesIcon } from "@hugeicons/core-free-icons";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AskPanel, type AskMessage } from "./ask-panel";
import { GooglyMascot } from "./googly-mascot";

export function AskBox() {
  const { token, authStatus } = useAuthStore(
    useShallow((s) => ({ token: s.token, authStatus: s.authStatus })),
  );
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msgs, setMsgs] = useState<AskMessage[]>([
    { id: 0, from: "ai", text: "Ask me about live score, run rate, batters, or bowlers!" },
  ]);

  function addMessage(from: AskMessage["from"], text: string) {
    setMsgs((m) => [...m, { id: m.length, from, text }]);
  }

  function ask(q: string): boolean {
    if (loading) return false;
    if (authStatus === "checking") {
      addMessage("ai", "Checking session, try again in a moment.");
      return false;
    }
    if (!token) {
      addMessage("ai", "Log in first to ask Match AI.");
      return false;
    }
    void sendQuestion(q);
    return true;
  }

  async function sendQuestion(q: string) {
    addMessage("user", q);
    setLoading(true);
    try {
      const res = await fetch("/api/matches/demo/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      addMessage("ai", res.ok ? data.answer : data.error || "Could not answer");
    } catch {
      addMessage("ai", "Network error — please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed right-4 bottom-20 z-30 lg:right-1 lg:bottom-4">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={<Button variant="secondary" size="lg" title="Ask Googly" className="googly-bob rounded-full border border-border shadow-xl lg:size-11 lg:p-0" />}
        >
          <GooglyMascot size={28} />
          {/* On desktop only the mascot shows, so it fits the page gutter and never covers the chat input. */}
          <span className="lg:sr-only">Ask Googly</span>
          <HugeiconsIcon icon={SparklesIcon} data-icon="inline-end" aria-hidden="true" className="text-primary lg:hidden" />
        </PopoverTrigger>
        <PopoverContent side="top" align="end" sideOffset={12} className="w-80 max-w-sm p-0 sm:w-96">
          <AskPanel
            msgs={msgs}
            loading={loading}
            onAsk={ask}
            onClose={() => setOpen(false)}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
