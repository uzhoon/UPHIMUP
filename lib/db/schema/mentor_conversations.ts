import { pgTable, uuid, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { users } from "./users";
import { mentors } from "./mentors";

/**
 * 멘토 대화 스레드 테이블
 * 사용자-멘토 단위의 대화 상태를 관리합니다.
 */
export const mentorConversations = pgTable(
  "mentor_conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    mentorId: uuid("mentor_id")
      .references(() => mentors.id, { onDelete: "cascade" })
      .notNull(),
    status: text("status").default("idle").notNull(), // "idle" | "waiting" | "replied" | "error" | "closed"
    lastMessageAt: timestamp("last_message_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    userMentorUnique: uniqueIndex("mentor_conversations_user_mentor_unique").on(
      table.userId,
      table.mentorId
    ),
  })
);

export type MentorConversation = typeof mentorConversations.$inferSelect;
export type NewMentorConversation = typeof mentorConversations.$inferInsert;
