import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { mentors, mentorConversations } from "@/lib/db/schema";
import { getDbUserOrThrow } from "@/server/actions/mentor-auth";

/**
 * 멘토 대화 스레드 get-or-create API
 * user_id + mentor_id 기준으로 중복 생성 방지합니다.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ mentorId: string }> }
) {
  try {
    const { mentorId } = await context.params;
    const dbUser = await getDbUserOrThrow();

    const mentorRows = await db
      .select()
      .from(mentors)
      .where(and(eq(mentors.id, mentorId), eq(mentors.isActive, true)))
      .limit(1);

    if (mentorRows.length === 0) {
      return NextResponse.json(
        { error: "Mentor not found" },
        { status: 404 }
      );
    }

    // Try insert, then select (idempotent)
    await db
      .insert(mentorConversations)
      .values({
        userId: dbUser.id,
        mentorId,
        status: "idle",
        lastMessageAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoNothing();

    const conversationRows = await db
      .select()
      .from(mentorConversations)
      .where(
        and(
          eq(mentorConversations.userId, dbUser.id),
          eq(mentorConversations.mentorId, mentorId)
        )
      )
      .limit(1);

    if (conversationRows.length === 0) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      conversation: conversationRows[0],
      mentor: mentorRows[0],
    });
  } catch (error) {
    console.error("Mentor conversation create failed:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
