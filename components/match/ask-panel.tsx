"use client";

import type { FormEvent } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { AiChat02Icon, Cancel01Icon, SentIcon, SparklesIcon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { AskThread, type AskMessage } from "./ask-thread";
import { GooglyMascot } from "./googly-mascot";

export type { AskMessage };
const CHIPS = ["Current score?", "Run rate?", "Top scorer?", "Last over?"];

interface AskPanelProps {
  msgs: AskMessage[];
  question: string;
  loading: boolean;
  onQuestionChange: (v: string) => void;
  onAsk: (q: string) => void;
  onClose: () => void;
}

export function AskPanel({ msgs, question, loading, onQuestionChange, onAsk, onClose }: AskPanelProps) {
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    onAsk(question);
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2.5 px-4 py-3">
        <GooglyMascot size={36} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">Googly</div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <HugeiconsIcon icon={AiChat02Icon} aria-hidden="true" className="size-3 shrink-0" />
            <span>Your Match AI</span>
          </div>
        </div>
        <Button type="button" variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close Match AI">
          <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" />
        </Button>
      </div>
      <Separator />
      <div className="flex flex-col gap-2.5 p-4">
        <AskThread msgs={msgs} loading={loading} />
        <div className="flex flex-wrap gap-1.5">
          {CHIPS.map((c) => (
            <Button key={c} type="button" variant="outline" size="xs" disabled={loading} onClick={() => onAsk(c)}>
              <HugeiconsIcon icon={SparklesIcon} data-icon="inline-start" aria-hidden="true" />
              {c}
            </Button>
          ))}
        </div>
      </div>
      <Separator />
      <form onSubmit={onSubmit} className="p-3">
        <InputGroup>
          <InputGroupInput
            aria-label="Ask a question about this match"
            autoComplete="off"
            value={question}
            onChange={(e) => onQuestionChange(e.target.value)}
            placeholder="Ask about this match…"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton type="submit" disabled={loading} variant="default" size="icon-xs" aria-label="Ask Googly">
              {loading ? <Spinner /> : <HugeiconsIcon icon={SentIcon} aria-hidden="true" />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </div>
  );
}
