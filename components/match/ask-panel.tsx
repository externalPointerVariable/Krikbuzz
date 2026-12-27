"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HugeiconsIcon } from "@hugeicons/react";
import { AiChat02Icon, Cancel01Icon, SentIcon, SparklesIcon } from "@hugeicons/core-free-icons";
import { askSchema, type AskValues } from "@/lib/match-schemas";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { AskThread, type AskMessage } from "./ask-thread";
import { GooglyMascot } from "./googly-mascot";

export type { AskMessage };
const CHIPS = ["Current score?", "Run rate?", "Top scorer?", "Last over?"];

interface AskPanelProps {
  msgs: AskMessage[];
  loading: boolean;
  /** Returns false when the question was not sent, so the text is kept. */
  onAsk: (q: string) => boolean;
  onClose: () => void;
}

export function AskPanel({ msgs, loading, onAsk, onClose }: AskPanelProps) {
  const { register, handleSubmit, reset, formState: { errors } } =
    useForm<AskValues>({ resolver: zodResolver(askSchema), defaultValues: { question: "" } });

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2.5 px-4 py-3">
        <GooglyMascot size={36} />
        <div className="min-w-0 flex-1">
          <div className="font-condensed text-lg leading-5 font-semibold tracking-wide">Googly</div>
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
      <form noValidate onSubmit={handleSubmit(({ question }) => { if (onAsk(question)) reset(); })} className="flex flex-col gap-2 p-3">
        <InputGroup>
          <InputGroupInput
            aria-label="Ask a question about this match"
            autoComplete="off"
            placeholder="Ask about this match…"
            aria-invalid={Boolean(errors.question) || undefined}
            {...register("question")}
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton type="submit" disabled={loading} variant="default" size="icon-xs" aria-label="Ask Googly">
              {loading ? <Spinner /> : <HugeiconsIcon icon={SentIcon} aria-hidden="true" />}
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
        <FieldError errors={[errors.question]} />
      </form>
    </div>
  );
}
