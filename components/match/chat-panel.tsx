"use client";

import { useState, type FormEvent } from "react";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ChatPanel() {
  const { token } = useAuthStore();
  const messages = useMatchStore((s) => s.chatMessages);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || !token) return;
    setSending(true);
    setError(null);
    const res = await fetch("/api/matches/demo/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text }),
    });
    const data = await res.json();
    setSending(false);
    if (!res.ok) {
      setError(data.error || "Message rejected");
      return;
    }
    setText("");
  }

  return (
    <section aria-label="Live chat" className="flex flex-col gap-3 rounded-[20px] border border-[#24314A] bg-[#131C2E] p-5">
      <h2 className="text-base font-semibold">Live Chat</h2>
      <div className="flex max-h-56 flex-col gap-2 overflow-y-auto text-sm">
        {messages.length === 0 ? (
          <p className="text-xs text-[#AAB8CE]">No messages yet.</p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="rounded-xl bg-[#0B1220] px-3 py-2">
              <span className="font-semibold text-[#C6F24E]">{m.user_name}: </span>
              <span className="text-[#EEF2F8]">{m.text}</span>
            </div>
          ))
        )}
      </div>
      <form onSubmit={onSubmit} className="flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={token ? "Say something..." : "Log in to chat"}
          disabled={!token || sending}
          className="border-[#2C4563] bg-[#0B1220] text-[#EEF2F8] placeholder:text-[#AAB8CE]"
        />
        <Button type="submit" disabled={!token || sending} className="bg-[#C6F24E] font-semibold text-[#0B1220] hover:bg-[#d4f76f]">
          Send
        </Button>
      </form>
      {error && <p className="text-xs text-[#FF6B5E]">{error}</p>}
    </section>
  );
}
