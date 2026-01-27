import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  mentorConversationReads,
  mentorConversations,
} from "@/lib/db/schema";
import { getDbUserOrThrow } from "@/server/actions/mentor-auth";
import {
  canAccessMentorConversation,
  getMentorAccess,
} from "@/server/actions/mentor-roles";

/**
 * 멘토 대화 읽음 처리
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { conversationId } = await context.params;
    const dbUser = await getDbUserOrThrow();

    const conversationRows = await db
      .select()
      .from(mentorConversations)
      .where(eq(mentorConversations.id, conversationId))
      .limit(1);

    if (conversationRows.length === 0) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    const access = await getMentorAccess(dbUser.id);
    const isOwner = conversationRows[0].userId === dbUser.id;
    const canMentorView = canAccessMentorConversation(
      access,
      conversationRows[0].mentorId
    );
    if (!isOwner && !canMentorView) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await db
      .insert(mentorConversationReads)
      .values({
        userId: dbUser.id,
        conversationId,
        lastSeenAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          mentorConversationReads.userId,
          mentorConversationReads.conversationId,
        ],
        set: { lastSeenAt: new Date(), updatedAt: new Date() },
      });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Mentor conversation read failed:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
