import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { sessions } from "./sessions";

/**
 * 메시지 테이블
 * 각 세션의 메시지 히스토리를 저장합니다.
 */
export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .references(() => sessions.id, { onDelete: "cascade" })
    .notNull(),
  role: text("role").notNull(), // "user" | "assistant" | "system"
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
