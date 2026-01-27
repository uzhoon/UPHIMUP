"use server";

import { db } from "@/lib/db";
import {
  sessions,
  messages,
  users,
  longTermMemories,
  personaSummaries,
  userProfiles,
  userStates,
} from "@/lib/db/schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { generateAIResponse, validateResponse } from "@/lib/ai/chat";
import { detectRepetition, extractKeywords } from "@/lib/ai/prompt";
import { classifySensitive, searchKbChunks } from "@/server/actions/rag";
import {
  generateRollingSummary,
  mergeSummaries,
  generatePersonaKeywords,
} from "@/lib/ai/memory";
import {
  getPersona,
  getRandomWelcomeMessage,
  type PersonaId,
} from "@/lib/ai/personas";
import { guardrailTexts, systemErrorMessages, uiEmptyMessages } from "@/lib/text";
import { buildRagToolCardsFromChunks } from "@/lib/ai/prompt/rag-cards";
import { eq, desc, and, sql } from "drizzle-orm";

const sessionListCache = new Map<
  string,
  { data: Array<any>; expiresAt: number }
>();
const SESSION_LIST_TTL_MS = 20 * 1000;
const PERSONA_LIST_TTL_MS = 20 * 1000;

const getSessionListCacheKey = (
  userId: string,
  personaId?: PersonaId,
  limit?: number,
  cursor?: string
) =>
  [
    userId,
    personaId ?? "all",
    String(limit ?? 10),
    cursor ?? "none",
  ].join(":");

const personaListCache = new Map<string, { data: Array<any>; expiresAt: number }>();

const getPersonaListCacheKey = (userId: string) => userId;

const persistPersonaSummary = async ({
  userId,
  personaId,
  sessionId,
  lastMessageAt,
  messages,
}: {
  userId: string;
  personaId: PersonaId;
  sessionId: string;
  lastMessageAt: Date;
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>;
}) => {
  const { summary, keywords } = await generatePersonaKeywords(messages);
  const existing = await db
    .select()
    .from(personaSummaries)
    .where(and(eq(personaSummaries.userId, userId), eq(personaSummaries.personaId, personaId)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(personaSummaries)
      .set({
        summary,
        keywords,
        sourceSessionId: sessionId,
        lastMessageAt,
        updatedAt: new Date(),
      })
      .where(eq(personaSummaries.id, existing[0].id));
  } else {
    await db.insert(personaSummaries).values({
      userId,
      personaId,
      sourceSessionId: sessionId,
      summary,
      keywords,
      lastMessageAt,
    });
  }
  personaListCache.delete(getPersonaListCacheKey(userId));
};

/**
 * 새 세션 생성
 */
export async function createSession(personaId: PersonaId) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  // 사용자 정보 확인 또는 생성
  let user;
  try {
    user = await db
      .select()
      .from(users)
      .where(eq(users.supabaseId, data.user.id))
      .limit(1);
  } catch (error: any) {
    console.error("Database error details:", {
      message: error?.message,
      code: error?.code,
      cause: error?.cause,
      stack: error?.stack,
    });
    
    // 더 자세한 에러 정보 제공
    const errorMessage = error?.message || error?.cause?.message || String(error);
    const errorCode = error?.code || error?.cause?.code;
    
    throw new Error(systemErrorMessages.dbQueryFailed(errorMessage, errorCode));
  }

  if (user.length === 0) {
    // 새 사용자 생성
    const isAnonymous = data.user.is_anonymous ?? false;
    // 익명 사용자는 고유한 email 값 채번 (UUID 기반)
    const anonymousEmail = isAnonymous || !data.user.email
      ? `anonymous_${data.user.id.replace(/-/g, "")}@uphim.anon`
      : data.user.email;
    
    const [newUser] = await db
      .insert(users)
      .values({
        supabaseId: data.user.id,
        email: anonymousEmail,
        name: data.user.user_metadata?.name,
        isAnonymous,
      })
      .returning();
    user = [newUser];
  }

  // 세션 생성
  const [session] = await db
    .insert(sessions)
    .values({
      userId: user[0].id,
      personaId,
      status: "active",
      startedAt: new Date(),
      lastMessagePreview: null,
      lastMessageAt: null,
    })
    .returning();

  // 환영 메시지 추가
  const persona = getPersona(personaId);
  const welcomeMessage = getRandomWelcomeMessage(persona);
  await db.insert(messages).values({
    sessionId: session.id,
    role: "assistant",
    content: welcomeMessage,
  });
  await db
    .update(sessions)
    .set({
      lastMessagePreview:
        welcomeMessage.length > 20
          ? `${welcomeMessage.slice(0, 20)}...`
          : welcomeMessage,
      lastMessageAt: new Date(),
    })
    .where(eq(sessions.id, session.id));

  // 첫 대화 시작 시 페르소나 요약을 비동기로 적재
  void persistPersonaSummary({
    userId: user[0].id,
    personaId,
    sessionId: session.id,
    lastMessageAt: new Date(),
    messages: [
      {
        role: "assistant",
        content: welcomeMessage,
      },
    ],
  }).catch((error) => {
    console.error("Failed to persist initial persona summary:", error);
  });

  return session;
}

/**
 * 메시지 전송 및 AI 응답 생성
 */
export async function sendMessage(sessionId: string, content: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  // 세션 확인
  const sessionList = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, sessionId), eq(sessions.isDeleted, false)))
    .limit(1);

  if (sessionList.length === 0) {
    throw new Error(systemErrorMessages.sessionNotFound);
  }

  const session = sessionList[0];

  if (session.status !== "active") {
    throw new Error(systemErrorMessages.sessionNotActive);
  }

  if (!session.userId) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  const [userRecord] = await db
    .select()
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);

  // 사용자 메시지 저장
  await db.insert(messages).values({
    sessionId,
    role: "user",
    content,
  });
  await db
    .update(sessions)
    .set({
      lastMessagePreview: content.length > 20 ? `${content.slice(0, 20)}...` : content,
      lastMessageAt: new Date(),
    })
    .where(eq(sessions.id, sessionId));

  // 최근 20개 메시지만 컨텍스트로 사용
  const messageHistory = await db
    .select()
    .from(messages)
    .where(eq(messages.sessionId, sessionId))
    .orderBy(desc(messages.createdAt))
    .limit(20);

  const recentMessages = [...messageHistory].reverse();

  const userOnlyMessages = recentMessages
    .filter((msg) => msg.role === "user")
    .map((msg) => msg.content);

  let repetitionDetected = false;
  if (userOnlyMessages.length >= 3) {
    const recentText = userOnlyMessages.slice(-3, -1).join(" ");
    const currentText = userOnlyMessages[userOnlyMessages.length - 1] ?? "";
    repetitionDetected = detectRepetition(
      extractKeywords(recentText),
      extractKeywords(currentText)
    );
  }

  const memorySummary =
    userRecord && !userRecord.isAnonymous
      ? (
          await db
            .select()
            .from(longTermMemories)
            .where(
              and(
                eq(longTermMemories.userId, userRecord.id),
                eq(longTermMemories.status, "active")
              )
            )
            .orderBy(desc(longTermMemories.createdAt))
            .limit(1)
        )[0]?.content
      : undefined;

  let ragContext: string | undefined;
  let sensitiveLabel: "low" | "moderate" | "high" = "low";

  try {
    const sensitiveResult = await classifySensitive(content);
    sensitiveLabel = sensitiveResult.label;

    if (sensitiveLabel !== "low") {
      const ragChunks = await searchKbChunks(content, 3);
      ragContext = buildRagToolCardsFromChunks(ragChunks, {
        situation: sensitiveLabel === "high" ? "고위험 상황" : "민감 상황",
      });

      const guardrailSummary = ragChunks
        .map((chunk, index) => {
          const trimmed =
            chunk.content.length > 200
              ? `${chunk.content.slice(0, 200)}...`
              : chunk.content;
          return `가이드 ${index + 1}: ${trimmed}`;
        })
        .join("\n");

      if (guardrailSummary) {
        const header =
          sensitiveLabel === "high"
            ? guardrailTexts.header.high
            : guardrailTexts.header.normal;
        await db.insert(messages).values({
          sessionId,
          role: "system",
          content: `${header}\n${guardrailSummary}`,
        });
        await db
          .update(sessions)
          .set({
            lastMessagePreview:
              header.length > 20 ? `${header.slice(0, 20)}...` : header,
            lastMessageAt: new Date(),
          })
          .where(eq(sessions.id, sessionId));
      }

    }

    if (sensitiveLabel !== "low" || repetitionDetected) {
      await db
        .update(sessions)
        .set({ isProtected: true })
        .where(eq(sessions.id, sessionId));
    }
  } catch (error) {
    console.error("Failed to classify sensitive topic:", error);
  }

  // AI 응답 생성
  let aiResponse = "";
  let aiProvider: string | null = null;
  let aiModel: string | null = null;
  let isFallbackResponse = false;
  try {
    // 사용자 프로필 및 상태 조회
    const [profile] = await db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userRecord.id))
      .limit(1);

    // 24시간 이내의 유효한 상태 조회
    const now = new Date();
    const [state] = await db
      .select()
      .from(userStates)
      .where(eq(userStates.userId, userRecord.id))
      .orderBy(desc(userStates.recordedAt))
      .limit(1);
    
    const validState = state && state.expiresAt > now ? state : null;

    const aiResult = await generateAIResponse(
      session.personaId as PersonaId,
      recentMessages.map((msg) => ({
        role: msg.role as "user" | "assistant" | "system",
        content: msg.content,
      })),
      memorySummary,
      ragContext,
      {
        nickname: profile?.nickname,
        ageBand: profile?.ageBand ?? undefined,
        interests: profile?.interestsStatic as string[] | undefined,
        moodState: validState?.moodState ?? undefined,
        conversationIntent: validState?.conversationIntent ?? undefined,
        faithOpenness: validState?.faithOpenness ?? undefined,
      }
    );
    aiResponse = aiResult.text;
    aiProvider = aiResult.provider;
    aiModel = aiResult.model;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes("RESOURCE_EXHAUSTED") ||
      message.includes("429") ||
      message.toLowerCase().includes("rate_limit")
    ) {
      aiResponse = systemErrorMessages.aiQuotaExceeded;
      isFallbackResponse = true;
    } else {
      throw error;
    }
  }

  // 응답 검증 (가드레일)
  if (!isFallbackResponse && !validateResponse(aiResponse)) {
    // 검증 실패 시 기본 응답
    const persona = getPersona(session.personaId as PersonaId);
    const fallbackResponse = "좀 더 생각해볼 시간이 필요하신가요?";
    await db.insert(messages).values({
      sessionId,
      role: "assistant",
      content: fallbackResponse,
    });
    await db
      .update(sessions)
      .set({
        lastMessagePreview:
          fallbackResponse.length > 20
            ? `${fallbackResponse.slice(0, 20)}...`
            : fallbackResponse,
        lastMessageAt: new Date(),
      })
      .where(eq(sessions.id, sessionId));
    return {
      message: fallbackResponse,
      provider: aiProvider,
      model: aiModel,
      isProtected: session.isProtected || repetitionDetected,
    };
  }

  // AI 응답 저장
  await db.insert(messages).values({
    sessionId,
    role: "assistant",
    content: aiResponse,
  });
  await db
    .update(sessions)
    .set({
      lastMessagePreview:
        aiResponse.length > 20 ? `${aiResponse.slice(0, 20)}...` : aiResponse,
      lastMessageAt: new Date(),
    })
    .where(eq(sessions.id, sessionId));

  // 롤링 요약 트리거 (20개 단위)
  try {
    if (userRecord && !userRecord.isAnonymous) {
      const [{ count }] = await db
        .select({ count: sql<number>`count(*)` })
        .from(messages)
        .where(eq(messages.sessionId, sessionId));

      const messageCount = Number(count ?? 0);

      if (messageCount > 0 && messageCount % 20 === 0) {
        const chunkMessages = await db
          .select()
          .from(messages)
          .where(eq(messages.sessionId, sessionId))
          .orderBy(desc(messages.createdAt))
          .limit(20);

        const chunkForSummary = [...chunkMessages]
          .reverse()
          .map((msg) => ({
            role: msg.role as "user" | "assistant" | "system",
            content: msg.content,
          }));

        const rollingSummary = await generateRollingSummary(chunkForSummary);

        await db
          .update(longTermMemories)
          .set({ status: "inactive" })
          .where(
            and(
              eq(longTermMemories.sourceSessionId, sessionId),
              eq(longTermMemories.status, "active")
            )
          );

        await db.insert(longTermMemories).values({
          userId: userRecord.id,
          type: rollingSummary.type,
          content: rollingSummary.content,
          status: "active",
          sourceSessionId: sessionId,
        });

        const lastMessageAt =
          chunkMessages[0]?.createdAt instanceof Date
            ? chunkMessages[0].createdAt
            : new Date(chunkMessages[0]?.createdAt ?? Date.now());
        await persistPersonaSummary({
          userId: userRecord.id,
          personaId: session.personaId as PersonaId,
          sessionId,
          lastMessageAt,
          messages: chunkForSummary,
        });

        const summaries = await db
          .select()
          .from(longTermMemories)
          .where(eq(longTermMemories.sourceSessionId, sessionId))
          .orderBy(desc(longTermMemories.createdAt));

        if (summaries.length > 3) {
          const overflow = summaries.slice(3);
          await Promise.all(
            overflow.map((summary) =>
              db
                .update(longTermMemories)
                .set({ status: "inactive" })
                .where(eq(longTermMemories.id, summary.id))
            )
          );
        }
      }

      const [{ userCount }] = await db
        .select({ userCount: sql<number>`count(*)` })
        .from(messages)
        .where(and(eq(messages.sessionId, sessionId), eq(messages.role, "user")));

      const normalizedUserCount = Number(userCount ?? 0);
      if (normalizedUserCount === 1 || normalizedUserCount % 5 === 0) {
        const recentMessages = await db
          .select()
          .from(messages)
          .where(eq(messages.sessionId, sessionId))
          .orderBy(desc(messages.createdAt))
          .limit(10);
        const chunkForSummary = [...recentMessages]
          .reverse()
          .map((msg) => ({
            role: msg.role as "user" | "assistant" | "system",
            content: msg.content,
          }));
        const lastMessageAt =
          recentMessages[0]?.createdAt instanceof Date
            ? recentMessages[0].createdAt
            : new Date(recentMessages[0]?.createdAt ?? Date.now());
        void persistPersonaSummary({
          userId: userRecord.id,
          personaId: session.personaId as PersonaId,
          sessionId,
          lastMessageAt,
          messages: chunkForSummary,
        }).catch((error) => {
          console.error("Failed to persist persona summary:", error);
        });
      }
    }
  } catch (error) {
    console.error("Failed to create rolling summary:", error);
  }

  return {
    message: aiResponse,
    provider: aiProvider,
    model: aiModel,
    isProtected: session.isProtected || repetitionDetected,
  };
}

/**
 * 익명 메시지 전송 (DB 저장 없음)
 */
export async function sendAnonymousMessage(
  personaId: PersonaId,
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>
) {
  const trimmedMessages = messages.slice(-20);
  try {
    const aiResult = await generateAIResponse(personaId, trimmedMessages);
    if (!validateResponse(aiResult.text)) {
      return { message: "좀 더 생각해볼 시간이 필요하신가요?" };
    }
    return {
      message: aiResult.text,
      provider: aiResult.provider,
      model: aiResult.model,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (
      message.includes("RESOURCE_EXHAUSTED") ||
      message.includes("429") ||
      message.toLowerCase().includes("rate_limit")
    ) {
      return { message: systemErrorMessages.aiQuotaExceeded };
    }
    throw error;
  }
}

/**
 * 세션 메시지 조회
 */
export async function getSessionMessages(sessionId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  const sessionList = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, sessionId), eq(sessions.isDeleted, false)))
    .limit(1);

  if (sessionList.length === 0) {
    throw new Error(systemErrorMessages.sessionNotFound);
  }

  const messageList = await db
    .select()
    .from(messages)
    .where(eq(messages.sessionId, sessionId))
    .orderBy(messages.createdAt);

  return messageList;
}

/**
 * 세션 재개
 */
export async function resumeSession(sessionId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  // 세션 확인
  const sessionList = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, sessionId), eq(sessions.isDeleted, false)))
    .limit(1);

  if (sessionList.length === 0) {
    throw new Error(systemErrorMessages.sessionNotFound);
  }

  const session = sessionList[0];

  // 세션이 종료된 경우 활성화
  if (session.status === "ended") {
    await db
      .update(sessions)
      .set({ status: "active", endedAt: null })
      .where(eq(sessions.id, sessionId));
  }

  return session;
}

/**
 * 세션 종료
 */
export async function endSession(sessionId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  const sessionList = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.id, sessionId), eq(sessions.isDeleted, false)))
    .limit(1);

  if (sessionList.length === 0) {
    throw new Error(systemErrorMessages.sessionNotFound);
  }

  const session = sessionList[0];

  if (!session.userId) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  try {
    const [userRecord] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    if (userRecord && !userRecord.isAnonymous) {
      const allMessages = await db
        .select()
        .from(messages)
        .where(eq(messages.sessionId, sessionId))
        .orderBy(messages.createdAt);

      const rollingSummaries = await db
        .select()
        .from(longTermMemories)
        .where(eq(longTermMemories.sourceSessionId, sessionId))
        .orderBy(longTermMemories.createdAt);

      const summaryChunks = rollingSummaries.map((summary) => summary.content);
      const coveredCount = rollingSummaries.length * 20;
      const remainingMessages = allMessages.slice(coveredCount);

      if (remainingMessages.length > 0) {
        const remainingSummary = await generateRollingSummary(
          remainingMessages.map((msg) => ({
            role: msg.role as "user" | "assistant" | "system",
            content: msg.content,
          }))
        );
        summaryChunks.push(remainingSummary.content);
      }

      if (summaryChunks.length > 0) {
        const finalSummary = await mergeSummaries(summaryChunks);

        await db
          .update(longTermMemories)
          .set({ status: "inactive" })
          .where(eq(longTermMemories.sourceSessionId, sessionId));

        await db.insert(longTermMemories).values({
          userId: userRecord.id,
          type: "session_summary",
          content: finalSummary,
          status: "active",
          sourceSessionId: sessionId,
        });
      }

      const lastChunk = allMessages.slice(-20);
      if (lastChunk.length > 0) {
        const lastMessageAt =
          lastChunk[lastChunk.length - 1]?.createdAt instanceof Date
            ? lastChunk[lastChunk.length - 1].createdAt
            : new Date(lastChunk[lastChunk.length - 1]?.createdAt ?? Date.now());
        await persistPersonaSummary({
          userId: userRecord.id,
          personaId: session.personaId as PersonaId,
          sessionId,
          lastMessageAt,
          messages: lastChunk.map((msg) => ({
            role: msg.role as "user" | "assistant" | "system",
            content: msg.content,
          })),
        });
      }
    }
  } catch (error) {
    console.error("Failed to finalize session summary:", error);
  }

  await db
    .update(sessions)
    .set({ status: "ended", endedAt: new Date() })
    .where(eq(sessions.id, sessionId));

  return { success: true };
}

/**
 * 사용자의 세션 목록 조회
 */
export async function getUserSessions(options?: {
  personaId?: PersonaId;
  limit?: number;
  cursor?: string;
}) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return [];
  }

  // 사용자 정보 확인
  const userList = await db
    .select()
    .from(users)
    .where(eq(users.supabaseId, data.user.id))
    .limit(1);

  if (userList.length === 0) {
    return [];
  }

  const limit = options?.limit ?? 10;
  const personaId = options?.personaId;
  const cursor = options?.cursor ? new Date(options.cursor) : undefined;
  const cacheKey = getSessionListCacheKey(
    userList[0].id,
    personaId,
    limit,
    options?.cursor
  );
  const cached = sessionListCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const sessionList = await db
    .select()
    .from(sessions)
    .where(
      and(
        eq(sessions.userId, userList[0].id),
        eq(sessions.isDeleted, false),
        personaId ? eq(sessions.personaId, personaId) : sql`true`,
        cursor
          ? sql`coalesce(${sessions.lastMessageAt}, ${sessions.createdAt}) < ${cursor}`
          : sql`true`
      )
    )
    .orderBy(desc(sql`coalesce(${sessions.lastMessageAt}, ${sessions.createdAt})`))
    .limit(limit);

  const result = sessionList.map((session) => ({
    ...session,
    summary: session.lastMessagePreview ?? uiEmptyMessages.sessions.summaryFallback,
    lastMessageAt: session.lastMessageAt ?? session.createdAt,
  }));
  sessionListCache.set(cacheKey, {
    data: result,
    expiresAt: Date.now() + SESSION_LIST_TTL_MS,
  });
  return result;
}

/**
 * 사용자 페르소나 요약 목록 조회
 */
export async function getUserPersonaSummaries() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    return [];
  }

  const userList = await db
    .select()
    .from(users)
    .where(eq(users.supabaseId, data.user.id))
    .limit(1);

  if (userList.length === 0) {
    return [];
  }

  const cacheKey = getPersonaListCacheKey(userList[0].id);
  const cached = personaListCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  let summaries = [];
  try {
    summaries = await db
      .select()
      .from(personaSummaries)
      .where(eq(personaSummaries.userId, userList[0].id))
      .orderBy(desc(personaSummaries.lastMessageAt));
  } catch (error) {
    console.error("Failed to load persona summaries:", error);
    return [];
  }

  const result = summaries.map((summary) => ({
    ...summary,
    keywords: summary.keywords ?? [],
  }));

  personaListCache.set(cacheKey, {
    data: result,
    expiresAt: Date.now() + PERSONA_LIST_TTL_MS,
  });

  return result;
}

/**
 * 세션 소프트 삭제
 */
export async function softDeleteSession(sessionId: string) {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) {
    throw new Error(systemErrorMessages.userNotAuthenticated);
  }

  await db
    .update(sessions)
    .set({ isDeleted: true, status: "ended", endedAt: new Date() })
    .where(eq(sessions.id, sessionId));

  return { success: true };
}
