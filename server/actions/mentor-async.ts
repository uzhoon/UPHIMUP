import { and, asc, desc, eq, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  mentorConversations,
  mentorMessages,
  mentorMessageJobs,
  mentors,
} from "@/lib/db/schema";
import { generateMentorReply } from "@/lib/ai/mentor-reply";

/**
 * 멘토 비동기 응답 처리 (DB 큐 기반)
 * TODO: 실제 큐/스케줄러로 교체 (ex. Supabase Edge Functions, BullMQ)
 */
export async function enqueueMentorReply(
  conversationId: string,
  mentorId: string
) {
  await db.insert(mentorMessageJobs).values({
    conversationId,
    mentorId,
    status: "pending",
    runAt: new Date(),
    updatedAt: new Date(),
  });
}

export async function processMentorJobs(limit = 5) {
  const jobs = await db
    .select()
    .from(mentorMessageJobs)
    .where(
      and(
        eq(mentorMessageJobs.status, "pending"),
        lte(mentorMessageJobs.runAt, new Date())
      )
    )
    .orderBy(asc(mentorMessageJobs.runAt))
    .limit(limit);

  for (const job of jobs) {
    const updated = await db
      .update(mentorMessageJobs)
      .set({
        status: "processing",
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(mentorMessageJobs.id, job.id),
          eq(mentorMessageJobs.status, "pending")
        )
      )
      .returning();

    if (updated.length === 0) continue;

    try {
      const [conversation] = await db
        .select()
        .from(mentorConversations)
        .where(eq(mentorConversations.id, job.conversationId))
        .limit(1);

      const [mentor] = await db
        .select()
        .from(mentors)
        .where(eq(mentors.id, job.mentorId))
        .limit(1);

      if (!conversation || !mentor) {
        throw new Error("Conversation or mentor not found");
      }

      const recentMessages = await db
        .select()
        .from(mentorMessages)
        .where(eq(mentorMessages.conversationId, job.conversationId))
        .orderBy(desc(mentorMessages.createdAt))
        .limit(12);

      const llmMessages = [...recentMessages]
        .reverse()
        .map((msg) => ({
          role: msg.role === "mentor" ? ("assistant" as const) : ("user" as const),
          content: msg.content,
        }));

      const replyText = await generateMentorReply(
        {
          displayName: mentor.displayName,
          mbtiType: mentor.mbtiType,
          groupName: mentor.groupName,
          intro: mentor.intro,
          recommendedFor: mentor.recommendedFor,
          styleTags: (mentor.styleTags as string[]) ?? [],
        },
        llmMessages
      );

      await db.insert(mentorMessages).values({
        conversationId: job.conversationId,
        role: "mentor",
        content: replyText,
        clientMessageId: crypto.randomUUID(),
      });

      await db
        .update(mentorConversations)
        .set({
          status: "replied",
          lastMessageAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(mentorConversations.id, job.conversationId));

      await db
        .update(mentorMessageJobs)
        .set({
          status: "done",
          updatedAt: new Date(),
        })
        .where(eq(mentorMessageJobs.id, job.id));
    } catch (error) {
      console.error("Mentor job failed:", error);
      await db
        .update(mentorMessageJobs)
        .set({
          status: "failed",
          attempts: job.attempts + 1,
          lastError: error instanceof Error ? error.message : String(error),
          updatedAt: new Date(),
        })
        .where(eq(mentorMessageJobs.id, job.id));

      await db
        .update(mentorConversations)
        .set({
          status: "error",
          updatedAt: new Date(),
        })
        .where(eq(mentorConversations.id, job.conversationId));
    }
  }

  return { processed: jobs.length };
}
