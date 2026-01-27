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
    const isAnonymous = data.user.is_anonymous ?? false;
    const email = isAnonymous || !data.user.email
      ? `anonymous_${data.user.id.replace(/-/g, "")}@uphim.anon`
      : data.user.email;
    const [created] = await db
      .insert(users)
      .values({
        supabaseId: data.user.id,
        email,
        name: data.user.user_metadata?.name,
        isAnonymous,
      })
      .returning();
    if (!created) {
      throw new Error(systemErrorMessages.userNotAuthenticated);
    }
    return created;
  }

  return dbUser[0];
}
