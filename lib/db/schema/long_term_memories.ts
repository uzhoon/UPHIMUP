import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";
import { sessions } from "./sessions";

/**
 * 장기 기억 테이블
 * 요약된 신호(비판단적 요약)만 저장합니다.
 */
export const longTermMemories = pgTable("long_term_memories", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  type: text("type").notNull(), // tone_preference | repeated_theme | sensitive_area | session_summary
  content: text("content").notNull(),
  status: text("status").default("active").notNull(), // active | inactive
  sourceSessionId: uuid("source_session_id").references(() => sessions.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type LongTermMemory = typeof longTermMemories.$inferSelect;
export type NewLongTermMemory = typeof longTermMemories.$inferInsert;
