import { pgTable, uuid, text, boolean, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export const mentors = pgTable("mentors", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(), // e.g., "MBTI_INFP"
  displayName: text("display_name").notNull(),
  mbtiType: text("mbti_type").notNull(),
  groupName: text("group_name").notNull(), // Diplomats, Analysts, etc.
  keywords: jsonb("keywords").$type<string[]>().notNull().default([]),
  intro: text("intro").notNull(),
  recommendedFor: text("recommended_for").notNull(),
  styleTags: jsonb("style_tags").$type<string[]>().notNull().default([]),
  toneProfile: text("tone_profile").notNull().default('neutral'),
  contraTags: jsonb("contra_tags").$type<string[]>().notNull().default([]),
  openingMessage: text("opening_message"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Mentor = typeof mentors.$inferSelect;
export type NewMentor = typeof mentors.$inferInsert;
