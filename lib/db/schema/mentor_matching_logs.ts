import { pgTable, uuid, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { users } from "./users";

export const mentorMatchingLogs = pgTable("mentor_matching_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id), // Nullable for anonymous or untracked
  conversationId: text("conversation_id").notNull(),
  userMessageCount: integer("user_message_count").notNull(),
  userFeatures: jsonb("user_features").notNull(),
  candidates: jsonb("candidates"), // Optional logging of candidates considered
  top3: jsonb("top3").notNull(), // The final result
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type MentorMatchingLog = typeof mentorMatchingLogs.$inferSelect;
export type NewMentorMatchingLog = typeof mentorMatchingLogs.$inferInsert;
