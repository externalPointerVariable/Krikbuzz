import { AU, GB_ENG, IN, NZ, PK, ZA } from "country-flag-icons/react/3x2";

/** The teams in lib/cricket/rosters.ts. Inline SVG: emoji flags do not render on Windows. */
const FLAGS: Record<string, typeof IN> = {
  India: IN,
  Australia: AU,
  England: GB_ENG,
  "South Africa": ZA,
  Pakistan: PK,
  "New Zealand": NZ,
};

export function TeamFlag({ team }: { team: string }) {
  const Flag = FLAGS[team];
  return Flag ? <Flag aria-hidden="true" className="h-[0.8em] w-[1.2em] shrink-0 rounded-xs" /> : null;
}
