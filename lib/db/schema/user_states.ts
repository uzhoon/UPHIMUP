import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";

export const userStates = pgTable("user_states", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  moodState: text("mood_state"), // happy, sad, anxious, tired, neutral, angry
  conversationIntent: text("conversation_intent"), // comfort, advice, chat, vent, prayer
  faithOpenness: text("faith_openness"), // open, neutral, closed
  recordedAt: timestamp("recorded_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at").notNull(), // recorded_at + 24h
  source: text("source").default("login_checkin"), // login_checkin | in_conversation
});

export type UserState = typeof userStates.$inferSelect;
export type NewUserState = typeof userStates.$inferInsert;
