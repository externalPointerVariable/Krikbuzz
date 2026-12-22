"use client";

import { useState, type FormEvent } from "react";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Live Chat</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex max-h-48 flex-col gap-1.5 overflow-y-auto text-sm">
          {messages.length === 0 ? (
            <p className="text-xs text-muted-foreground">No messages yet.</p>
          ) : (
            messages.map((m) => (
              <p key={m.id}>
                <span className="font-medium">{m.user_name}: </span>
                <span>{m.text}</span>
              </p>
            ))
          )}
        </div>
        <form onSubmit={onSubmit} className="flex gap-2">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={token ? "Say something..." : "Log in to chat"}
            disabled={!token || sending}
          />
          <Button type="submit" disabled={!token || sending}>Send</Button>
        </form>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </CardContent>
    </Card>
  );
}
