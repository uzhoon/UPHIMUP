import {
  pgTable,
  uuid,
  text,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { mentorConversations } from "./mentor_conversations";
import { mentors } from "./mentors";

/**
 * 멘토 비동기 응답 큐 테이블
 * 실제 큐를 대체하는 임시 DB 기반 작업 큐입니다.
 */
export const mentorMessageJobs = pgTable(
  "mentor_message_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .references(() => mentorConversations.id, { onDelete: "cascade" })
      .notNull(),
    mentorId: uuid("mentor_id")
      .references(() => mentors.id, { onDelete: "cascade" })
      .notNull(),
    status: text("status").default("pending").notNull(), // pending | processing | done | failed
    attempts: integer("attempts").default(0).notNull(),
    lastError: text("last_error"),
    runAt: timestamp("run_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    statusIndex: index("mentor_message_jobs_status_idx").on(
      table.status,
      table.runAt
    ),
  })
);

export type MentorMessageJob = typeof mentorMessageJobs.$inferSelect;
export type NewMentorMessageJob = typeof mentorMessageJobs.$inferInsert;
