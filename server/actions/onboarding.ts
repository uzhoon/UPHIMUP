"use server";

import { db } from "@/lib/db";
import { userProfiles, userStates, users } from "@/lib/db/schema";
import { eq, desc, and, gt } from "drizzle-orm";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { nicknameData } from "@/lib/text/nickname-data";
import { randomInt } from "crypto";

export async function getUserProfile() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) return null;

  // Supabase ID로 user 테이블 조회
  const dbUser = await db.query.users.findFirst({
    where: eq(users.supabaseId, user.id),
  });

  if (!dbUser) return null;

  const profile = await db.query.userProfiles.findFirst({
    where: eq(userProfiles.userId, dbUser.id),
  });

  return profile || null;
}

export async function createUserProfile(data: {
  nickname: string;
  ageBand?: string;
  interestsStatic?: string[];
}) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) throw new Error("Unauthorized");

  const dbUser = await db.query.users.findFirst({
    where: eq(users.supabaseId, user.id),
  });

  if (!dbUser) throw new Error("User not found");

  const [profile] = await db
    .insert(userProfiles)
    .values({
      userId: dbUser.id,
      nickname: data.nickname,
      ageBand: data.ageBand,
      interestsStatic: data.interestsStatic,
    })
    .returning();

  return profile;
}

export async function updateUserProfile(data: {
  nickname?: string;
  ageBand?: string;
  interestsStatic?: string[];
}) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) throw new Error("Unauthorized");

  const dbUser = await db.query.users.findFirst({
    where: eq(users.supabaseId, user.id),
  });

  if (!dbUser) throw new Error("User not found");

  const [profile] = await db
    .update(userProfiles)
    .set({
        ...data,
        updatedAt: new Date(),
    })
    .where(eq(userProfiles.userId, dbUser.id))
    .returning();

  return profile;
}

export async function getLatestUserState() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) return null;

  const dbUser = await db.query.users.findFirst({
    where: eq(users.supabaseId, user.id),
  });

  if (!dbUser) return null;

  const state = await db.query.userStates.findFirst({
    where: eq(userStates.userId, dbUser.id),
    orderBy: [desc(userStates.recordedAt)],
  });

  if (!state) return null;

  // Check 24h validity
  const now = new Date();
  const isValid = state.expiresAt > now;

  return { ...state, isValid };
}

export async function saveUserState(data: {
  moodState?: string;
  conversationIntent?: string;
  faithOpenness?: string;
  source?: "login_checkin" | "in_conversation";
}) {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) throw new Error("Unauthorized");

  const dbUser = await db.query.users.findFirst({
    where: eq(users.supabaseId, user.id),
  });

  if (!dbUser) throw new Error("User not found");

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours later

  const [state] = await db
    .insert(userStates)
    .values({
      userId: dbUser.id,
      moodState: data.moodState,
      conversationIntent: data.conversationIntent,
      faithOpenness: data.faithOpenness,
      source: data.source || "login_checkin",
      recordedAt: now,
      expiresAt: expiresAt,
    })
    .returning();

  return state;
}

export async function generateNickname() {
  const { prefixes, suffixes } = nicknameData;
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
  
  // Add 3 digit random number to avoid duplicates (US-ONB-006 mentions similar logic or just avoid duplicates)
  // PRD says "중복 방지 숫자/이모지 옵션"
  const randomNum = Math.floor(Math.random() * 900) + 100; // 100-999
  
  return `${prefix}${suffix}${randomNum}`;
}
