import { describe, expect, it } from "vitest";
import { isLocallyAbusive, moderateText } from "@/lib/moderation";

describe("lib/moderation", () => {
  it("allows harmless cricket banter", async () => {
    expect(isLocallyAbusive("Kill it Kohli! Smash a sixer!")).toBe(false);
    expect(isLocallyAbusive("What a deadly yorker, clean bowled!")).toBe(false);
    expect((await moderateText("Come on boys, finish them!")).allowed).toBe(true);
  });

  it("blocks English and Hinglish abuse including obfuscated spellings", async () => {
    expect(isLocallyAbusive("you are a bhenchod")).toBe(true);
    expect(isLocallyAbusive("total chutiya umpiring")).toBe(true);
    expect(isLocallyAbusive("f*ck this team")).toBe(true);
    expect((await moderateText("madarchod")).allowed).toBe(false);
  });

  it("blocks inflected and stretched abuse but not cricketers' names", () => {
    for (const t of ["fucking idiot", "fuuuck off", "you bitches"]) expect(isLocallyAbusive(t)).toBe(true);
    for (const t of ["Dickwella on strike", "Suraj Randiv", "smash it!!!"]) expect(isLocallyAbusive(t)).toBe(false);
  });
});
