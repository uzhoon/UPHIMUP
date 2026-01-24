import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users";
import { sessions } from "./sessions";

/**
 * 페르소나 요약 테이블
 * 사용자-페르소나별 최신 요약/키워드를 저장합니다.
 */
export const personaSummaries = pgTable("persona_summaries", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .references(() => users.id)
    .notNull(),
  personaId: text("persona_id").notNull(),
  sourceSessionId: uuid("source_session_id").references(() => sessions.id),
  summary: text("summary"),
  keywords: text("keywords").array(),
  lastMessageAt: timestamp("last_message_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type PersonaSummary = typeof personaSummaries.$inferSelect;
export type NewPersonaSummary = typeof personaSummaries.$inferInsert;
