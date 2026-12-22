export interface TeamRoster {
  name: string;
  batters: string[];
  bowlers: string[];
}

export interface MatchScriptConfig {
  id: number;
  title: string;
  teams: [TeamRoster, TeamRoster];
}

const makeTeam = (name: string, prefix: string): TeamRoster => ({
  name,
  batters: Array.from({ length: 11 }, (_, i) => `${prefix} Batter ${i + 1}`),
  bowlers: Array.from({ length: 5 }, (_, i) => `${prefix} Bowler ${i + 1}`),
});

export const MATCH_SCRIPTS: Record<number, MatchScriptConfig> = {
  1: {
    id: 1,
    title: "Mumbai Mavericks vs Chennai Chargers",
    teams: [makeTeam("Mumbai Mavericks", "MM"), makeTeam("Chennai Chargers", "CC")],
  },
  2: {
    id: 2,
    title: "Delhi Dynamos vs Bengaluru Blazers",
    teams: [makeTeam("Delhi Dynamos", "DD"), makeTeam("Bengaluru Blazers", "BB")],
  },
  3: {
    id: 3,
    title: "Kolkata Knights vs Jaipur Royals",
    teams: [makeTeam("Kolkata Knights", "KK"), makeTeam("Jaipur Royals", "JR")],
  },
};

