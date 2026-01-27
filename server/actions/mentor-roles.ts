import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { mentorAccounts } from "@/lib/db/schema/mentor_accounts";

export type MentorRole = "master" | "mentor";

export type MentorAccess = {
  isMentor: boolean;
  isMaster: boolean;
  mentorIds: string[];
};

/**
 * 멘토 권한 조회
 */
export async function getMentorAccess(userId: string): Promise<MentorAccess> {
  const accounts = await db
    .select()
    .from(mentorAccounts)
    .where(eq(mentorAccounts.userId, userId));

  if (accounts.length === 0) {
    return { isMentor: false, isMaster: false, mentorIds: [] };
  }

  const isMaster = accounts.some((account) => account.role === "master");
  const mentorIds = accounts
    .filter((account) => account.mentorId)
    .map((account) => account.mentorId as string);

  return {
    isMentor: true,
    isMaster,
    mentorIds,
  };
}

export function canAccessMentorConversation(
  access: MentorAccess,
  mentorId: string
) {
  if (!access.isMentor) return false;
  if (access.isMaster) return true;
  return access.mentorIds.includes(mentorId);
}
