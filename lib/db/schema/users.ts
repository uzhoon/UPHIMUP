import { pgTable, uuid, text, timestamp, boolean } from "drizzle-orm/pg-core";

/**
 * 사용자 테이블
 * Supabase Auth와 연동되는 사용자 정보를 저장합니다.
 */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  supabaseId: text("supabase_id").unique().notNull(),
  email: text("email").unique(),
  name: text("name"),
  isAnonymous: boolean("is_anonymous").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
