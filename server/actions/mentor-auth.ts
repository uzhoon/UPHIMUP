import { eq } from "drizzle-orm";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema/users";
import { systemErrorMessages } from "@/lib/text/system/errors";

/**
 * 멘토 전용 API 인증 유틸
 * Supabase 사용자 → DB 사용자 매핑을 보장합니다.
 */
export async function getDbUserOrThrow() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  const dbUser = await db
    .select()
    .from(users)
    .where(eq(users.supabaseId, data.user.id))
    .limit(1);

  if (dbUser.length === 0) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  return dbUser[0];
}
