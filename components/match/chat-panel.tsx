"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useShallow } from "zustand/react/shallow";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, Chat01Icon, SentIcon } from "@hugeicons/core-free-icons";
import { chatSchema, type ChatValues } from "@/lib/match-schemas";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useMatchStore } from "@/lib/stores/match-store";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { ChatThread } from "./chat-thread";
import { FixedNumber } from "./fixed-number";

export function ChatPanel() {
  const { token, authStatus } = useAuthStore(
    useShallow((s) => ({ token: s.token, authStatus: s.authStatus })),
  );
  const { messages, loading, loadError } = useMatchStore(
    useShallow((s) => ({ messages: s.chatMessages, loading: s.loading, loadError: s.error })),
  );
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } =
    useForm<ChatValues>({ resolver: zodResolver(chatSchema), defaultValues: { text: "" } });
  const isCheckingAuth = authStatus === "checking";
  const canChat = Boolean(token) && !isCheckingAuth;
  const error = errors.text?.message ?? errors.root?.message;

  async function onSubmit(values: ChatValues) {
    try {
      const res = await fetch("/api/matches/demo/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (!res.ok) {
        setError("root", { message: data.error || "Message rejected" });
        return;
      }
      reset();
    } catch {
      setError("root", { message: "Network error — message not sent" });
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
          <Badge variant="outline"><FixedNumber value={loading ? null : messages.length} chars={2} /> msgs</Badge>
        </CardAction>
      </CardHeader>
      {/* Fixed height: a send error takes room from the thread, never moves the input. */}
      <CardContent className="flex h-72 grow flex-col gap-3">
        <ChatThread messages={messages} loading={loading} error={loadError} />
        {error && (
          <Alert variant="destructive"><HugeiconsIcon icon={AlertCircleIcon} aria-hidden="true" /><AlertDescription>{error}</AlertDescription></Alert>
        )}
      </CardContent>
      <CardFooter className="bg-transparent">
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="w-full">
          <InputGroup>
            <InputGroupInput
              aria-label="Chat message"
              autoComplete="off"
              placeholder={placeholder}
              readOnly={isSubmitting}
              disabled={!canChat}
              aria-invalid={Boolean(errors.text) || undefined}
              {...register("text")}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton type="submit" disabled={!canChat || isSubmitting} variant="default" size="icon-xs" aria-label="Send message">
                {isSubmitting ? <Spinner /> : <HugeiconsIcon icon={SentIcon} aria-hidden="true" />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
      </CardFooter>
    </Card>
  );
}
