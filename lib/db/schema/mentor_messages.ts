import {
  pgTable,
  uuid,
  text,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { mentorConversations } from "./mentor_conversations";

/**
 * 멘토 대화 메시지 테이블
 * 멘토-사용자 메시지를 저장합니다.
 */
export const mentorMessages = pgTable(
  "mentor_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .references(() => mentorConversations.id, { onDelete: "cascade" })
      .notNull(),
    role: text("role").notNull(), // "user" | "mentor"
    content: text("content").notNull(),
    clientMessageId: uuid("client_message_id").notNull(), // 중복 방지용 클라이언트 UUID
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    clientMessageUnique: uniqueIndex("mentor_messages_client_message_unique").on(
      table.clientMessageId
    ),
    conversationIndex: index("mentor_messages_conversation_idx").on(
      table.conversationId,
      table.createdAt
    ),
  })
);

export type MentorMessage = typeof mentorMessages.$inferSelect;
export type NewMentorMessage = typeof mentorMessages.$inferInsert;
