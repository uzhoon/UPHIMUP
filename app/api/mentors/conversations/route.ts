import { NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  mentorConversations,
  mentorConversationReads,
  mentorMessages,
  mentors,
  userProfiles,
  users,
} from "@/lib/db/schema";
import { getDbUserOrThrow } from "@/server/actions/mentor-auth";
import { getMentorAccess } from "@/server/actions/mentor-roles";

/**
 * 멘토 대화함 목록 API
 */
export async function GET() {
  try {
    const dbUser = await getDbUserOrThrow();

    const access = await getMentorAccess(dbUser.id);

    const baseQuery = db
      .select({
        conversationId: mentorConversations.id,
        status: mentorConversations.status,
        lastMessageAt: mentorConversations.lastMessageAt,
        lastSeenAt: mentorConversationReads.lastSeenAt,
        requesterId: mentorConversations.userId,
        requesterEmail: users.email,
        requesterName: users.name,
        requesterIsAnonymous: users.isAnonymous,
        requesterNickname: userProfiles.nickname,
        mentorId: mentors.id,
        mentorName: mentors.displayName,
        mentorMbti: mentors.mbtiType,
        mentorGroup: mentors.groupName,
      })
      .from(mentorConversations)
      .leftJoin(mentors, eq(mentorConversations.mentorId, mentors.id))
      .leftJoin(users, eq(mentorConversations.userId, users.id))
      .leftJoin(userProfiles, eq(mentorConversations.userId, userProfiles.userId))
      .leftJoin(
        mentorConversationReads,
        and(
          eq(mentorConversationReads.conversationId, mentorConversations.id),
          eq(mentorConversationReads.userId, dbUser.id)
        )
      )
      .orderBy(desc(mentorConversations.lastMessageAt));

    if (access.isMentor && !access.isMaster && access.mentorIds.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const rows = access.isMentor
      ? access.isMaster
        ? await baseQuery
        : await baseQuery.where(
            inArray(mentorConversations.mentorId, access.mentorIds)
          )
      : await baseQuery.where(eq(mentorConversations.userId, dbUser.id));

    const conversationIds = rows
      .map((row) => row.conversationId)
      .filter(Boolean);

    let lastMessageMap = new Map<string, string>();
    let lastMessageRoleMap = new Map<string, string>();
    let lastMessageAtMap = new Map<string, Date>();
    let lastMentorAtMap = new Map<string, Date>();
    if (conversationIds.length > 0) {
      const lastMessages = await db
        .select({
          conversationId: mentorMessages.conversationId,
          content: mentorMessages.content,
          createdAt: mentorMessages.createdAt,
          role: mentorMessages.role,
        })
        .from(mentorMessages)
        .where(inArray(mentorMessages.conversationId, conversationIds))
        .orderBy(desc(mentorMessages.createdAt));

      for (const message of lastMessages) {
        if (!lastMessageMap.has(message.conversationId)) {
          lastMessageMap.set(message.conversationId, message.content);
          lastMessageRoleMap.set(message.conversationId, message.role);
          lastMessageAtMap.set(message.conversationId, message.createdAt);
        }
        if (
          message.role === "mentor" &&
          !lastMentorAtMap.has(message.conversationId)
        ) {
          lastMentorAtMap.set(message.conversationId, message.createdAt);
        }
      }
    }

    const grouped = new Map<
      string,
      {
        requester: {
          id: string;
          email: string | null;
          name: string | null;
          nickname: string | null;
          isAnonymous: boolean | null;
        };
        latestConversationId: string;
        latestStatus: "idle" | "waiting" | "replied" | "error" | "closed";
        latestLastMessageAt: Date;
        latestMentor: {
          id: string;
          name: string;
          mbti: string;
          group: string;
        };
        lastMessagePreview: string | null;
        conversationCount: number;
        hasNew: boolean;
        statusIndicator:
          | "urgent"
          | "unread_over_1h"
          | "unread_under_1h"
          | "read_no_reply_over_10m"
          | "read_no_reply_under_10m"
          | "replied";
      }
    >();

    const now = new Date();

    for (const row of rows) {
      if (!row.requesterId) continue;
      const lastSeenAt = row.lastSeenAt ?? null;
      const lastMessageAt =
        lastMessageAtMap.get(row.conversationId) ?? row.lastMessageAt;
      const lastMessageRole = lastMessageRoleMap.get(row.conversationId);
      const lastMentorAt = lastMentorAtMap.get(row.conversationId) ?? null;
      const isUnread = !lastSeenAt || lastMessageAt > lastSeenAt;
      const hasNew = isUnread;
      const unreadDurationMs = now.getTime() - lastMessageAt.getTime();
      const readDurationMs = lastSeenAt
        ? now.getTime() - lastSeenAt.getTime()
        : 0;

      const isUrgent =
        lastMessageRole === "user" &&
        /우울|죽고|자살|자해|충동|극단|괴로|살기\s*싫|끝내|해치고/i.test(
          lastMessageMap.get(row.conversationId) ?? ""
        );

      let statusIndicator:
        | "urgent"
        | "unread_over_1h"
        | "unread_under_1h"
        | "read_no_reply_over_10m"
        | "read_no_reply_under_10m"
        | "replied" = "replied";

      if (isUrgent) {
        statusIndicator = "urgent";
      } else if (isUnread) {
        statusIndicator =
          unreadDurationMs > 60 * 60 * 1000
            ? "unread_over_1h"
            : "unread_under_1h";
      } else if (lastMessageRole === "mentor") {
        statusIndicator = "replied";
      } else if (!lastMentorAt || (lastSeenAt && lastMentorAt <= lastSeenAt)) {
        statusIndicator =
          readDurationMs > 10 * 60 * 1000
            ? "read_no_reply_over_10m"
            : "read_no_reply_under_10m";
      }

      const existing = grouped.get(row.requesterId);
      if (!existing) {
        grouped.set(row.requesterId, {
          requester: {
            id: row.requesterId,
            email: row.requesterEmail,
            name: row.requesterName,
            nickname: row.requesterNickname,
            isAnonymous: row.requesterIsAnonymous,
          },
          latestConversationId: row.conversationId,
          latestStatus: row.status as
            | "idle"
            | "waiting"
            | "replied"
            | "error"
            | "closed",
          latestLastMessageAt: lastMessageAt,
          latestMentor: {
            id: row.mentorId ?? "unknown",
            name: row.mentorName ?? "알 수 없음",
            mbti: row.mentorMbti ?? "-",
            group: row.mentorGroup ?? "",
          },
          lastMessagePreview: lastMessageMap.get(row.conversationId) ?? null,
          conversationCount: 1,
          hasNew,
          statusIndicator,
        });
        continue;
      }

      existing.conversationCount += 1;
      if (hasNew) {
        existing.hasNew = true;
      }
    }

    const items = Array.from(grouped.values()).map((item) => ({
      requester: item.requester,
      conversationId: item.latestConversationId,
      status: item.latestStatus,
      lastMessageAt: item.latestLastMessageAt,
      mentor: item.latestMentor,
      lastMessagePreview: item.lastMessagePreview,
      conversationCount: item.conversationCount,
      hasNew: item.hasNew,
      statusIndicator: item.statusIndicator,
    }));

    const priorityOrder = [
      "urgent",
      "unread_over_1h",
      "read_no_reply_over_10m",
      "unread_under_1h",
      "read_no_reply_under_10m",
      "replied",
    ] as const;
    const priorityIndex = new Map(
      priorityOrder.map((value, index) => [value, index])
    );

    items.sort((a, b) => {
      const aPriority = priorityIndex.get(a.statusIndicator) ?? 99;
      const bPriority = priorityIndex.get(b.statusIndicator) ?? 99;
      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }
      return b.lastMessageAt.getTime() - a.lastMessageAt.getTime();
    });

    return NextResponse.json({ items });
  } catch (error) {
    console.error("Failed to load mentor inbox:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
