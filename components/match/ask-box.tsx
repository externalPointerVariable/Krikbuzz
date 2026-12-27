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
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [msgs, setMsgs] = useState<AskMessage[]>([
    { id: 0, from: "ai", text: "Ask me about live score, run rate, batters, or bowlers!" },
  ]);

  async function submitQuestion(q: string) {
    if (!q.trim() || loading) return;
    if (authStatus === "checking") {
      setMsgs((m) => [...m, { id: Date.now(), from: "ai", text: "Checking session, try again in a moment." }]);
      return;
    }
    if (!token) {
      setMsgs((m) => [...m, { id: Date.now(), from: "ai", text: "Log in first to ask Match AI." }]);
      return;
    }
    setMsgs((m) => [...m, { id: Date.now(), from: "user", text: q }]);
    setQuestion("");
    setLoading(true);
    try {
      const res = await fetch("/api/matches/demo/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      setMsgs((m) => [...m, { id: Date.now() + 1, from: "ai", text: res.ok ? data.answer : data.error || "Could not answer" }]);
    } catch {
      setMsgs((m) => [...m, { id: Date.now() + 1, from: "ai", text: "Network error — please try again." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed right-4 bottom-20 z-30 lg:bottom-4">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={<Button variant="secondary" size="lg" className="googly-bob rounded-full border border-border shadow-xl" />}
        >
          <GooglyMascot size={28} />
          <span>Ask Googly</span>
          <HugeiconsIcon icon={SparklesIcon} data-icon="inline-end" aria-hidden="true" className="text-primary" />
        </PopoverTrigger>
        <PopoverContent side="top" align="end" sideOffset={12} className="w-80 max-w-sm p-0 sm:w-96">
          <AskPanel
            msgs={msgs}
            question={question}
            loading={loading}
            onQuestionChange={setQuestion}
            onAsk={(q) => void submitQuestion(q)}
            onClose={() => setOpen(false)}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
