import stadiumsData from "../../data/stadiums.json";
import { seededRand } from "./rand";

export type PitchType = "batting" | "pace" | "spin" | "balanced";
export type DewFactor = "Low" | "Moderate" | "High";

export interface StadiumInfo {
  name: string;
  city: string;
  country: string;
  pitch_type: PitchType;
}

export interface MatchConditions {
  stadium: StadiumInfo;
  humidityPct: number;
  windSpeedKmh: number;
  dewFactor: DewFactor;
}

export function getMatchConditions(scriptId: number, cycle = 1): MatchConditions {
  const rand = seededRand(scriptId * 7919 + cycle * 3571);
  const list = stadiumsData.stadiums as StadiumInfo[];
  const stadium = list[Math.floor(rand() * list.length) % list.length];
  const humidityPct = 42 + Math.floor(rand() * 48);
  const windSpeedKmh = 6 + Math.floor(rand() * 22);
  const dewRoll = rand();
  const dewFactor: DewFactor = dewRoll < 0.35 ? "Low" : dewRoll < 0.72 ? "Moderate" : "High";
  return { stadium, humidityPct, windSpeedKmh, dewFactor };
}
