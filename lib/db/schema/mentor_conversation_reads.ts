import { pgTable, uuid, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { users } from "./users";
import { mentorConversations } from "./mentor_conversations";

/**
 * 멘토 대화 읽음 상태
 * 사용자(멘토) 기준으로 마지막 확인 시각을 저장한다.
 */
export const mentorConversationReads = pgTable(
  "mentor_conversation_reads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    conversationId: uuid("conversation_id")
      .references(() => mentorConversations.id, { onDelete: "cascade" })
      .notNull(),
    lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    userConversationUnique: uniqueIndex(
      "mentor_conversation_reads_user_conversation_unique"
    ).on(table.userId, table.conversationId),
  })
);

export type MentorConversationRead = typeof mentorConversationReads.$inferSelect;
export type NewMentorConversationRead =
  typeof mentorConversationReads.$inferInsert;
