import { NextResponse } from "next/server";
import { and, asc, eq, gt, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { mentorConversations, mentorMessages } from "@/lib/db/schema";
import { getDbUserOrThrow } from "@/server/actions/mentor-auth";
import { enqueueMentorReply } from "@/server/actions/mentor-async";
import { canAccessMentorConversation, getMentorAccess } from "@/server/actions/mentor-roles";

/**
 * 멘토 메시지 목록 조회 / 사용자 메시지 전송 API
 * - GET: cursor 기반 증분 조회
 * - POST: 사용자 메시지 저장 + 비동기 응답 트리거
 */
export async function GET(
  req: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { conversationId } = await context.params;
    const dbUser = await getDbUserOrThrow();
    const url = new URL(req.url);
    const after = url.searchParams.get("after");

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

    let whereClause = eq(mentorMessages.conversationId, conversationId);

    if (after) {
      const [timestamp, afterId] = after.split("|");
      const afterDate = new Date(timestamp);
      if (!Number.isNaN(afterDate.getTime()) && afterId) {
        const combined = and(
          whereClause,
          or(
            gt(mentorMessages.createdAt, afterDate),
            and(
              eq(mentorMessages.createdAt, afterDate),
              gt(mentorMessages.id, afterId)
            )
          )
        );
        if (combined) {
          whereClause = combined;
        }
      }
    }

    const messages = await db
      .select()
      .from(mentorMessages)
      .where(whereClause)
      .orderBy(asc(mentorMessages.createdAt));

    return NextResponse.json({ messages });
  } catch (error) {
    console.error("Mentor messages GET failed:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { conversationId } = await context.params;
    const dbUser = await getDbUserOrThrow();
    const body = await req.json();
    const { content, clientMessageId } = body ?? {};

    if (!content || !clientMessageId) {
      return NextResponse.json(
        { error: "content and clientMessageId are required" },
        { status: 400 }
      );
    }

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

    const isOwner = conversationRows[0].userId === dbUser.id;
    const access = await getMentorAccess(dbUser.id);
    const canMentorSend = canAccessMentorConversation(
      access,
      conversationRows[0].mentorId
    );
    if (!isOwner && !canMentorSend) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const role = isOwner ? "user" : "mentor";

    const insertResult = await db
      .insert(mentorMessages)
      .values({
        conversationId,
        role,
        content,
        clientMessageId,
      })
      .onConflictDoNothing()
      .returning();

    const message =
      insertResult[0] ??
      (await db
        .select()
        .from(mentorMessages)
        .where(eq(mentorMessages.clientMessageId, clientMessageId))
        .limit(1))[0];

    await db
      .update(mentorConversations)
      .set({
        status: role === "user" ? "waiting" : "replied",
        lastMessageAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(mentorConversations.id, conversationId));

    if (role === "user") {
      // 비동기 응답 큐 적재
      await enqueueMentorReply(conversationId, conversationRows[0].mentorId);
    }

    return NextResponse.json({ message });
  } catch (error) {
    console.error("Mentor messages POST failed:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
