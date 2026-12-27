"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageAvatar, MessageContent } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Spinner } from "@/components/ui/spinner";

export interface AskMessage {
  id: number;
  from: "user" | "ai";
  text: string;
}

export function AskThread({ msgs, loading }: { msgs: AskMessage[]; loading: boolean }) {
  return (
    <div className="h-52">
      <MessageScrollerProvider autoScroll>
        <MessageScroller>
          <MessageScrollerViewport>
            <MessageScrollerContent>
              {msgs.map((m) => (
                <MessageScrollerItem key={m.id} messageId={String(m.id)} scrollAnchor={m.from === "user"}>
                  <Message align={m.from === "user" ? "end" : "start"}>
                    {m.from === "ai" && (
                      <MessageAvatar>
                        <Avatar size="sm"><AvatarFallback>AI</AvatarFallback></Avatar>
                      </MessageAvatar>
                    )}
                    <MessageContent>
                      <Bubble variant={m.from === "user" ? "default" : "secondary"}>
                        <BubbleContent>{m.text}</BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              ))}
              {loading && (
                <MessageScrollerItem key="thinking" messageId="thinking">
                  <Message align="start">
                    <MessageAvatar>
                      <Avatar size="sm"><AvatarFallback>AI</AvatarFallback></Avatar>
                    </MessageAvatar>
                    <MessageContent>
                      <Bubble variant="secondary">
                        <BubbleContent className="flex items-center gap-2 text-muted-foreground">
                          <Spinner />
                          <span>Checking match stats…</span>
                        </BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
    </div>
  );
}
