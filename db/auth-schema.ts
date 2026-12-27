import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<"fan" | "admin">().notNull().default("fan"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
