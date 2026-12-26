"use client";

import { useState, type FormEvent } from "react";
import { useAuthStore } from "@/lib/stores/auth-store";
import { GooglyMascot } from "./googly-mascot";

const CHIPS = ["Current score?", "Run rate?", "Top scorer?", "Last over?"];

export function AskBox() {
  const { token } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [msgs, setMsgs] = useState<Array<{ id: number; from: "user" | "ai"; text: string }>>([
    { id: 0, from: "ai", text: "Ask me about live score, run rate, batters, or bowlers!" },
  ]);

  async function askQuestion(q: string) {
    if (!q.trim() || loading) return;
    if (!token) {
      setMsgs((m) => [...m, { id: Date.now(), from: "ai", text: "Log in first to ask Match AI." }]);
      return;
    }
    setMsgs((m) => [...m, { id: Date.now(), from: "user", text: q }]);
    setQuestion("");
    setLoading(true);
    const res = await fetch("/api/matches/demo/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ question: q }),
    });
    const data = await res.json();
    setLoading(false);
    setMsgs((m) => [
      ...m,
      { id: Date.now() + 1, from: "ai", text: res.ok ? data.answer : data.error || "Could not answer" },
    ]);
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void askQuestion(question);
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <section aria-label="Match AI chat" className="googly-pop flex w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-[22px] border border-[#3A4C6E] bg-[#131C2E] shadow-2xl">
          <div className="flex items-center gap-2.5 bg-[#1B2740] px-3.5 py-3">
            <GooglyMascot size={40} />
            <div className="flex-1"><div className="font-bold">Googly</div><div className="text-xs text-[#AAB8CE]">Your Match AI</div></div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close Match AI" className="h-9 w-9 text-xl text-[#EEF2F8]">×</button>
          </div>
          <div aria-live="polite" className="flex h-52 flex-col gap-2 overflow-y-auto p-3.5 text-sm">
            {msgs.map((m) => (
              <div key={m.id} className={`max-w-[85%] rounded-2xl px-3 py-2 ${m.from === "user" ? "self-end bg-[#C6F24E] font-medium text-[#0B1220]" : "self-start bg-[#1B2740] text-[#EEF2F8]"}`}>
                {m.text}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5 px-3.5 pb-2.5">
            {CHIPS.map((c) => (
              <button key={c} type="button" onClick={() => void askQuestion(c)} className="rounded-full border border-[#2C4563] bg-[#0B1220] px-2.5 py-1 text-xs text-[#EEF2F8] hover:border-[#C6F24E]">
                {c}
              </button>
            ))}
          </div>
          <form onSubmit={onSubmit} className="flex gap-2 border-t border-[#24314A] p-3">
            <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about this match..." className="flex-1 rounded-xl border border-[#2C4563] bg-[#0B1220] px-3 py-1.5 text-sm text-[#EEF2F8] outline-none focus:border-[#C6F24E]" />
            <button type="submit" disabled={loading} className="rounded-xl bg-[#C6F24E] px-3.5 py-1.5 text-sm font-semibold text-[#0B1220]">{loading ? "..." : "Ask"}</button>
          </form>
        </section>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Toggle Googly Match AI" className="googly-bob flex items-center gap-2.5 rounded-full border border-[#3A4C6E] bg-[#1B2740] px-4 py-2 text-sm font-bold text-[#EEF2F8] shadow-xl hover:border-[#C6F24E]">
        <GooglyMascot size={32} />
        <span>Ask Googly</span>
      </button>
    </div>
  );
}
