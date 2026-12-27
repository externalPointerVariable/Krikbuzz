import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { TeamFlag } from "@/components/match/team-flag";
import { MATCH_SCRIPTS } from "@/lib/cricket/rosters";

it("has a flag for every team that can play", () => {
  for (const { name } of Object.values(MATCH_SCRIPTS).flatMap((s) => s.teams)) {
    expect(renderToStaticMarkup(createElement(TeamFlag, { team: name })), name).toContain("<svg");
  }
});
