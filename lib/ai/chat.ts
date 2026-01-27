import { getPersona, type PersonaId } from "./personas";
import { generateTextWithMeta, type LlmResult } from "./llm";
import {
  SYSTEM_PROMPT,
  DEVELOPER_PROMPT,
  ASSISTANT_TEMPLATE,
  REWRITE_PROMPT,
  ruleCheck,
  extractKeywords,
} from "./prompt";
import { RAG_TOOL_CARD_FORMAT } from "./prompt/rag-cards";

export interface UserContext {
  nickname?: string;
  ageBand?: string;
  interests?: string[];
  moodState?: string;
  conversationIntent?: string;
  faithOpenness?: string;
}

/**
 * AI 응답 생성
 * 
 * @param personaId 페르소나 ID
 * @param messages 대화 히스토리
 * @param memorySummary 장기 기억 요약
 * @param ragContext RAG 안전 가이드
 * @param userContext 사용자 프로필 및 상태 정보
 * @returns AI 응답 텍스트
 */
export async function generateAIResponse(
  personaId: PersonaId,
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>,
  memorySummary?: string,
  ragContext?: string,
  userContext?: UserContext
): Promise<LlmResult> {
  const persona = getPersona(personaId);

  const userContextBlock = userContext
    ? `\n\n[사용자 정보]\n` +
      (userContext.nickname ? `- 이름(별칭): ${userContext.nickname}\n` : "") +
      (userContext.ageBand ? `- 연령대: ${userContext.ageBand}\n` : "") +
      (userContext.interests && userContext.interests.length > 0 ? `- 관심사: ${userContext.interests.join(", ")}\n` : "") +
      (userContext.moodState ? `- 오늘 기분/상태: ${userContext.moodState}\n` : "") +
      (userContext.conversationIntent ? `- 오늘 대화 의도: ${userContext.conversationIntent}\n` : "") +
      (userContext.faithOpenness ? `- 종교/신앙 개방성: ${userContext.faithOpenness}\n` : "")
    : "";

  const memoryBlock = memorySummary
    ? `\n\n[장기기억 요약]\n${memorySummary}`
    : "";

  const ragBlock = ragContext
    ? `\n\n[TOOL_CARDS]\n${normalizeRagContext(ragContext)}`
    : "";

  const systemPrompt = [
    SYSTEM_PROMPT,
    DEVELOPER_PROMPT,
    persona.systemPrompt,
    ASSISTANT_TEMPLATE,
    userContextBlock,
    memoryBlock,
    ragBlock,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const result = await generateTextWithMeta({
      systemPrompt,
      messages: messages.filter((msg) => msg.role !== "system"),
      temperature: 0.7,
      maxOutputTokens: 1024,
    });

    const userMessages = messages.filter((msg) => msg.role === "user");
    const lastUser = userMessages[userMessages.length - 1]?.content ?? "";
    const recentUser = userMessages
      .slice(Math.max(0, userMessages.length - 4), userMessages.length - 1)
      .map((msg) => msg.content)
      .join(" ");

    const checked = ruleCheck(result.text, {
      recentKeywords: extractKeywords(recentUser),
      currentKeywords: extractKeywords(lastUser),
    });
    if (checked.violations.length === 0) {
      return result;
    }

    const rewrite = await generateTextWithMeta({
      systemPrompt: REWRITE_PROMPT,
      messages: [
        {
          role: "user",
          content: `Original:\n${result.text}\n\nViolations:\n${checked.violations.join(
            ", "
          )}`,
        },
      ],
      temperature: 0.4,
      maxOutputTokens: 512,
    });

    return rewrite;
  } catch (error) {
    console.error("Error generating AI response:", error);
    throw error;
  }
}

/**
 * 가드레일: 응답이 비판단적이고 비해결 원칙을 준수하는지 검증
 * (초기에는 기본 검증만 수행, 향후 확장 가능)
 */
export function validateResponse(response: string): boolean {
  // 금지 단어 목록 (예시)
  const forbiddenWords = [
    "해야 한다",
    "해야 해",
    "해야 합니다",
    "해야 합니다",
    "해결책은",
    "정답은",
    "올바른",
    "잘못된",
  ];

  const lowerResponse = response.toLowerCase();
  return !forbiddenWords.some((word) => lowerResponse.includes(word));
}

function normalizeRagContext(ragContext: string) {
  const trimmed = ragContext.trim();
  if (trimmed.startsWith("{") && trimmed.includes("\"tool_cards\"")) {
    return trimmed;
  }

  return RAG_TOOL_CARD_FORMAT.replace(
    /\"one_liner\": \"[^\"]+\"/,
    `"one_liner": "${escapeJson(ragContext)}"`
  );
}

function escapeJson(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}
