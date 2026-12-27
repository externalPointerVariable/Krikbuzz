import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChatThread } from "@/components/match/chat-thread";

const render = (props: Partial<Parameters<typeof ChatThread>[0]>) =>
  renderToStaticMarkup(createElement(ChatThread, { messages: [], loading: false, error: null, ...props }));

describe("ChatThread states", () => {
  it("shows a loader, not the empty state, while messages load", () => {
    const html = render({ loading: true });
    expect(html).toContain("Loading messages…");
    expect(html).not.toContain("No messages yet");
  });

  it("distinguishes an empty thread from a failed load", () => {
    expect(render({})).toContain("No messages yet");
    expect(render({ error: "boom" })).toContain("load messages");
  });
});
