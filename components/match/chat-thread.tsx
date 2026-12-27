"use client";

import { format, isValid } from "date-fns";
import { HugeiconsIcon } from "@hugeicons/react";
import { AlertCircleIcon, Chat01Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import type { ChatItem } from "@/lib/stores/match-types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageHeader } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Spinner } from "@/components/ui/spinner";

function formatTime(iso: string) {
  const d = new Date(iso);
  return isValid(d) ? format(d, "HH:mm") : "";
}

interface ChatThreadProps {
  messages: ChatItem[];
  loading: boolean;
  error: string | null;
}

export function ChatThread({ messages, loading, error }: ChatThreadProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner aria-label="Loading messages…" className="size-6 text-muted-foreground" />
        </div>
      ) : messages.length === 0 ? (
        <Empty className="flex-1 py-6">
          <EmptyHeader>
            <EmptyMedia variant="icon"><HugeiconsIcon icon={error ? AlertCircleIcon : Chat01Icon} aria-hidden="true" /></EmptyMedia>
            <EmptyTitle>{error ? "Couldn’t load messages" : "No messages yet"}</EmptyTitle>
            <EmptyDescription>{error ? "Reconnecting to the match…" : "Say hello to fellow fans watching live."}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <MessageScrollerProvider autoScroll>
          <MessageScroller>
            <MessageScrollerViewport>
              <MessageScrollerContent>
                {messages.map((m) => (
                  <MessageScrollerItem key={m.id} messageId={m.id}>
                    <Message>
                      <MessageAvatar>
                        <Avatar size="sm"><AvatarFallback>{m.user_name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
                      </MessageAvatar>
                      <MessageContent>
                        <MessageHeader>{m.user_name}</MessageHeader>
                        <Bubble variant="secondary"><BubbleContent>{m.text}</BubbleContent></Bubble>
                        <MessageFooter className="gap-1">
                          <HugeiconsIcon icon={Clock01Icon} aria-hidden="true" className="size-3 shrink-0" />
                          <span>{formatTime(m.created_at)}</span>
                        </MessageFooter>
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                ))}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton />
          </MessageScroller>
        </MessageScrollerProvider>
      )}
    </div>
  );
}
