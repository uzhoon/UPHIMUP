"use server";

import { db } from "@/lib/db";
import { longTermMemories, users } from "@/lib/db/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { and, eq, desc } from "drizzle-orm";

type MemoryFilters = {
  type?: string;
  status?: "active" | "inactive";
};

async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error("User not authenticated");
  }

  const [userRecord] = await db
    .select()
    .from(users)
    .where(eq(users.supabaseId, data.user.id))
    .limit(1);

  if (!userRecord) {
    throw new Error("User record not found");
  }

  if (userRecord.isAnonymous) {
    throw new Error("Long-term memory is not available for anonymous users");
  }

  return userRecord;
}

export async function getUserMemories(
  userId: string,
  filters?: MemoryFilters
) {
  const userRecord = await getCurrentUser();

  if (userRecord.id !== userId) {
    throw new Error("Unauthorized memory access");
  }

  const conditions = [eq(longTermMemories.userId, userId)];
  if (filters?.type) {
    conditions.push(eq(longTermMemories.type, filters.type));
  }
  if (filters?.status) {
    conditions.push(eq(longTermMemories.status, filters.status));
  }

  return db
    .select()
    .from(longTermMemories)
    .where(and(...conditions))
    .orderBy(desc(longTermMemories.createdAt));
}

export async function toggleMemoryStatus(
  memoryId: string,
  status: "active" | "inactive"
) {
  const userRecord = await getCurrentUser();

  const [memory] = await db
    .select()
    .from(longTermMemories)
    .where(eq(longTermMemories.id, memoryId))
    .limit(1);

  if (!memory || memory.userId !== userRecord.id) {
    throw new Error("Memory not found");
  }

  await db
    .update(longTermMemories)
    .set({ status, updatedAt: new Date() })
    .where(eq(longTermMemories.id, memoryId));

  return { success: true };
}

export async function deleteMemory(memoryId: string) {
  const userRecord = await getCurrentUser();

  const [memory] = await db
    .select()
    .from(longTermMemories)
    .where(eq(longTermMemories.id, memoryId))
    .limit(1);

  if (!memory || memory.userId !== userRecord.id) {
    throw new Error("Memory not found");
  }

  await db.delete(longTermMemories).where(eq(longTermMemories.id, memoryId));
  return { success: true };
}

export async function deleteAllMemories(userId: string) {
  const userRecord = await getCurrentUser();

  if (userRecord.id !== userId) {
    throw new Error("Unauthorized memory access");
  }

  await db
    .delete(longTermMemories)
    .where(eq(longTermMemories.userId, userId));

  return { success: true };
}
