import {
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

export interface BallScoreJson {
  runs: number;
  wickets: number;
  legalBalls: number;
  runRate: number;
  target: number | null;
}

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<"fan" | "admin">().notNull().default("fan"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const matches = pgTable("matches", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  status: text("status").notNull().default("live"),
  cycle: integer("cycle").notNull().default(1),
  innings: integer("innings").notNull().default(1),
  currentOver: integer("current_over").notNull().default(1),
  scriptId: integer("script_id").notNull().default(1),
  deliveryIndex: integer("delivery_index").notNull().default(0),
  lastSeq: integer("last_seq").notNull().default(0),
  simRunning: boolean("sim_running").notNull().default(false),
});

export const balls = pgTable(
  "balls",
  {
    matchId: text("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    seq: integer("seq").notNull(),
    cycle: integer("cycle").notNull(),
    innings: integer("innings").notNull(),
    overNo: integer("over_no").notNull(),
    ballNo: integer("ball_no").notNull(),
    deliveryIndex: integer("delivery_index").notNull(),
    striker: text("striker").notNull(),
    nonStriker: text("non_striker").notNull(),
    bowler: text("bowler").notNull(),
    runsBat: integer("runs_bat").notNull().default(0),
    extraRuns: integer("extra_runs").notNull().default(0),
    extraType: text("extra_type"),
    wicketType: text("wicket_type"),
    playerOut: text("player_out"),
    score: jsonb("score").$type<BallScoreJson>().notNull(),
    commentary: text("commentary"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.matchId, t.seq] }),
    unique().on(t.matchId, t.cycle, t.innings, t.deliveryIndex),
  ],
);

export const predictions = pgTable(
  "predictions",
  {
    matchId: text("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    cycle: integer("cycle").notNull(),
    innings: integer("innings").notNull(),
    overNo: integer("over_no").notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    bucket: text("bucket").notNull(),
    points: integer("points"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.cycle, t.innings, t.overNo, t.userId] })],
);

export const chatMessages = pgTable("chat_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  matchId: text("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const inningsSummaries = pgTable(
  "innings_summaries",
  {
    matchId: text("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    cycle: integer("cycle").notNull(),
    innings: integer("innings").notNull(),
    summary: text("summary").notNull(),
    highlights: jsonb("highlights").$type<string[]>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.matchId, t.cycle, t.innings] })],
);
