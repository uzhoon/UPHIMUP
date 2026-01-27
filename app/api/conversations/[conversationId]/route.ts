import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { mentorConversations, mentorMessages, mentors } from "@/lib/db/schema";
import { getDbUserOrThrow } from "@/server/actions/mentor-auth";
import { canAccessMentorConversation, getMentorAccess } from "@/server/actions/mentor-roles";

/**
 * 멘토 대화 스레드 상세 조회 API
 * user_id 권한 검증 후 conversation + messages를 반환합니다.
 */
export async function GET(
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

    const mentorRows = await db
      .select()
      .from(mentors)
      .where(eq(mentors.id, conversationRows[0].mentorId))
      .limit(1);

    const messages = await db
      .select()
      .from(mentorMessages)
      .where(eq(mentorMessages.conversationId, conversationId))
      .orderBy(asc(mentorMessages.createdAt));

    return NextResponse.json({
      conversation: conversationRows[0],
      mentor: mentorRows[0] ?? null,
      messages,
      isOwner,
    });
  } catch (error) {
    console.error("Conversation fetch failed:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
