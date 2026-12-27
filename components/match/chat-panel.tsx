"use client";

import { useState, type FormEvent } from "react";
import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, Chat01Icon, SentIcon } from "@hugeicons/core-free-icons";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { ChatThread } from "./chat-thread";

export function ChatPanel() {
  const { token, authStatus } = useAuthStore(
    useShallow((s) => ({ token: s.token, authStatus: s.authStatus })),
  );
  const messages = useMatchStore((s) => s.chatMessages);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const isCheckingAuth = authStatus === "checking";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || !token || sending || isCheckingAuth) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/matches/demo/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Message rejected"); return; }
      setText("");
    } catch {
      setError("Network error — message not sent");
    } finally {
      setSending(false);
    }
  }

  const placeholder = isCheckingAuth ? "Checking session…" : token ? "Say something…" : "Log in to chat";

  return (
    <Card aria-label="Live chat" className="flex h-full flex-col">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <HugeiconsIcon icon={Chat01Icon} aria-hidden="true" className="size-4 shrink-0 text-primary" />
          <span>Live Chat</span>
        </CardTitle>
        <CardAction>
          <Badge variant="outline">{messages.length} msgs</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <ChatThread messages={messages} />
        {isCheckingAuth && (
          <div role="status" className="flex items-center gap-2 text-xs text-muted-foreground"><Spinner /><span>Checking session…</span></div>
        )}
        {error && (
          <Alert variant="destructive"><HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" /><AlertDescription>{error}</AlertDescription></Alert>
        )}
      </CardContent>
      <CardFooter className="bg-transparent">
        <form onSubmit={onSubmit} className="w-full">
          <InputGroup>
            <InputGroupInput
              aria-label="Chat message"
              autoComplete="off"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={placeholder}
              disabled={!token || sending || isCheckingAuth}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton type="submit" disabled={!token || sending || isCheckingAuth} variant="default" size="icon-xs" aria-label="Send message">
                {sending ? <Spinner /> : <HugeiconsIcon icon={SentIcon} aria-hidden="true" />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
      </CardFooter>
    </Card>
  );
}
