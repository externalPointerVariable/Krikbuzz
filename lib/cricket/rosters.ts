import teamsData from "../../data/teams_playing_xi.json";
import profilesData from "../../data/player_profiles.json";

export interface TeamRoster {
  name: string;
  batters: string[];
  bowlers: string[];
  paceBowlers: string[];
  spinBowlers: string[];
}

export interface MatchScriptConfig {
  id: number;
  title: string;
  teams: [TeamRoster, TeamRoster];
}

const profileMap = new Map(profilesData.players.map((p) => [`${p.team}:${p.name}`, p]));

function buildRoster(teamName: string): TeamRoster {
  const entry = teamsData.teams.find((t) => t.team === teamName);
  if (!entry) throw new Error(`Missing team in teams_playing_xi.json: ${teamName}`);

  const bowlers = entry.playing_xi.filter((name) => {
    const p = profileMap.get(`${teamName}:${name}`);
    return p && (p.role.includes("Bowler") || p.role.includes("All-rounder")) && p.bowling_style;
  });

  const paceBowlers = bowlers.filter((n) =>
    /fast|medium/i.test(profileMap.get(`${teamName}:${n}`)?.bowling_style || ""),
  );
  const spinBowlers = bowlers.filter((n) => !paceBowlers.includes(n));
  const fallback = bowlers.length > 0 ? bowlers : entry.playing_xi.slice(-5);

  return {
    name: teamName,
    batters: [...entry.playing_xi],
    bowlers: fallback,
    paceBowlers: paceBowlers.length > 0 ? paceBowlers : fallback,
    spinBowlers: spinBowlers.length > 0 ? spinBowlers : fallback,
  };
}

export const MATCH_SCRIPTS: Record<number, MatchScriptConfig> = {
  1: {
    id: 1,
    title: "India vs Australia · T20 WC 2026",
    teams: [buildRoster("India"), buildRoster("Australia")],
  },
  2: {
    id: 2,
    title: "England vs South Africa · T20 WC 2026",
    teams: [buildRoster("England"), buildRoster("South Africa")],
  },
  3: {
    id: 3,
    title: "Pakistan vs New Zealand · T20 WC 2026",
    teams: [buildRoster("Pakistan"), buildRoster("New Zealand")],
  },
};
