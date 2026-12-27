"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Chat01Icon, Radio02Icon, Target02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";

export type MobileTab = "live" | "predict" | "chat";

const ITEMS: Array<{ id: MobileTab; label: string; icon: typeof Radio02Icon }> = [
  { id: "live", label: "Live", icon: Radio02Icon },
  { id: "predict", label: "Predict", icon: Target02Icon },
  { id: "chat", label: "Chat", icon: Chat01Icon },
];

export function MobileNav({ active, onChange }: { active: MobileTab; onChange: (tab: MobileTab) => void }) {
  return (
    <nav
      aria-label="Match sections"
      className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-card/95 p-1 shadow-xl backdrop-blur lg:hidden"
    >
      {ITEMS.map((item) => {
        const isActive = active === item.id;
        return (
          <Button
            key={item.id}
            type="button"
            size="sm"
            variant={isActive ? "default" : "ghost"}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onChange(item.id)}
            className="min-h-10 rounded-full px-4"
          >
            <HugeiconsIcon icon={item.icon} data-icon="inline-start" aria-hidden="true" />
            {item.label}
          </Button>
        );
      })}
    </nav>
  );
}
