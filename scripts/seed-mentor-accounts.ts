import { config } from "dotenv";
config({ path: ".env.local" });
import { eq, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { mentorAccounts, users } from "@/lib/db/schema";

const MASTER_HANDLES = ["uphimup", "slvna7"];

function normalizeHandle(value?: string | null) {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.toLowerCase();
}

async function findUserIdByHandle(handle: string) {
  const likeHandle = `%${handle}%`;
  const rows = await db
    .select()
    .from(users)
    .where(
      or(
        eq(users.supabaseId, handle),
        sql`lower(${users.email}) like ${likeHandle}`,
        sql`lower(${users.name}) = ${handle}`
      )
    )
    .limit(1);

  return rows[0]?.id ?? null;
}

async function upsertMasterMentor(userId: string) {
  await db
    .insert(mentorAccounts)
    .values({
      userId,
      mentorId: null,
      role: "master",
    })
    .onConflictDoUpdate({
      target: [mentorAccounts.userId, mentorAccounts.mentorId],
      set: { role: "master", updatedAt: new Date() },
    });
}

async function run() {
  console.log("⏳ Seeding mentor_accounts (master roles)...");

  for (const rawHandle of MASTER_HANDLES) {
    const handle = normalizeHandle(rawHandle);
    if (!handle) continue;

    const userId = await findUserIdByHandle(handle);
    if (!userId) {
      console.warn(
        `⚠️ User not found for handle "${handle}". Check email/name/supabaseId.`
      );
      continue;
    }

    await upsertMasterMentor(userId);
    console.log(`✅ Master mentor assigned: ${handle}`);
  }

  console.log("✅ mentor_accounts seed completed");
}

run().catch((error) => {
  console.error("❌ mentor_accounts seed failed:", error);
  process.exit(1);
});
