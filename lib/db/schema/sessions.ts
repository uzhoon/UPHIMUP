import { pgTable, uuid, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { users } from "./users";

/**
 * 세션 테이블
 * 각 대화 세션을 저장합니다.
 */
export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id),
  personaId: text("persona_id").notNull(), // "mom" | "teacher" | "sibling" | "friend"
  status: text("status").default("active").notNull(), // "active" | "ended"
  isProtected: boolean("is_protected").default(false).notNull(), // 보호 구간 활성화 여부
  creditDeducted: boolean("credit_deducted").default(false).notNull(), // 크레딧 차감 여부 (에픽 3에서 사용)
  isDeleted: boolean("is_deleted").default(false).notNull(), // 소프트 삭제 여부
  lastMessagePreview: text("last_message_preview"), // 목록용 마지막 메시지 요약
  lastMessageAt: timestamp("last_message_at"), // 목록용 마지막 메시지 시각
  startedAt: timestamp("started_at").defaultNow().notNull(), // 세션 시작 시간
  createdAt: timestamp("created_at").defaultNow().notNull(),
  endedAt: timestamp("ended_at"), // 세션 종료 시간
});

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;
