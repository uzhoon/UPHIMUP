import {
  pgTable,
  uuid,
  text,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { mentors } from "./mentors";

/**
 * 멘토 계정/권한 매핑 테이블
 * role: "master" | "mentor"
 */
export const mentorAccounts = pgTable(
  "mentor_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    mentorId: uuid("mentor_id").references(() => mentors.id, {
      onDelete: "set null",
    }),
    role: text("role").notNull().default("mentor"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => ({
    userMentorUnique: uniqueIndex("mentor_accounts_user_mentor_unique").on(
      table.userId,
      table.mentorId
    ),
    roleIndex: index("mentor_accounts_role_idx").on(table.role),
  })
);

export type MentorAccount = typeof mentorAccounts.$inferSelect;
export type NewMentorAccount = typeof mentorAccounts.$inferInsert;
