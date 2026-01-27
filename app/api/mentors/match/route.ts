import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { mentors, mentorMatchingLogs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  extractUserMessages,
  extractUserFeatures,
  calculateMentorScores,
  calculateMatchPercentages,
  generateRecommendationReasons,
} from "@/lib/ai/mentor-matching";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { conversationId, userId, messages } = body;

    if (!conversationId || !messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Invalid input: conversationId and messages are required." },
        { status: 400 }
      );
    }

    // 1. Filter User Messages
    const userMessages = extractUserMessages(messages);
    if (userMessages.length === 0) {
        // Return active mentors randomly or default if no user messages
        // But the requirement says handle low messages in features/matching
        // Let's proceed, extraction will handle empty/low messages
    }

    // 2. Extract Features
    const userFeatures = await extractUserFeatures(userMessages);

    // 3. Fetch Active Mentors
    const activeMentors = await db
      .select()
      .from(mentors)
      .where(eq(mentors.isActive, true));

    if (activeMentors.length === 0) {
      return NextResponse.json(
        { error: "No active mentors available." },
        { status: 503 }
      );
    }

    // 4. Score Mentors
    const scoredMentors = calculateMentorScores(userFeatures, activeMentors);

    // 5. Calculate Match Percentages & Filter Top 3
    const top3WithPercent = calculateMatchPercentages(scoredMentors);
    
    // 6. Generate Reasons
    const top3 = await Promise.all(
      top3WithPercent.slice(0, 3).map(async (item) => {
        const reasons = await generateRecommendationReasons(
          userFeatures,
          item.mentor
        );
        return {
          mentorId: item.mentor.id,
          mbtiType: item.mentor.mbtiType,
          displayName: item.mentor.displayName,
          groupName: item.mentor.groupName,
          styleTags: item.mentor.styleTags as string[],
          ...item,
          reasons,
        };
      })
    );

    // Format for response
    const responseTop3 = top3.map(t => ({
        mentorId: t.mentor.id,
        mbtiType: t.mentor.mbtiType,
        displayName: t.mentor.displayName,
        groupName: t.mentor.groupName,
        styleTags: t.mentor.styleTags as string[],
        matchPercent: t.matchPercent,
        reasons: t.reasons
    }));

    // 7. Log Result (Async)
    // We don't await this to keep response fast, but in serverless usually we should or use waitUntil
    // Next.js App Router API routes can await. It's safer to await for data integrity.
    try {
      await db.insert(mentorMatchingLogs).values({
        userId: userId || null, // handle undefined
        conversationId,
        userMessageCount: userMessages.length,
        userFeatures,
        candidates: scoredMentors.map(s => ({ 
            code: s.mentor.code, 
            score: s.rawScore 
        })),
        top3: responseTop3,
      });
    } catch (logError) {
      console.error("Failed to log mentor matching:", logError);
    }

    return NextResponse.json({
      top3: responseTop3,
      userFeatures, // Optional: return for debug or UI insights
    });
  } catch (error) {
    console.error("Mentor matching API error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
