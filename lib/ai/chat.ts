import { getPersona, type PersonaId } from "./personas";
import { generateTextWithMeta, type LlmResult } from "./llm";

/**
 * Gemini API를 사용하여 AI 응답 생성
 * 
 * @param personaId 페르소나 ID
 * @param messages 대화 히스토리
 * @returns AI 응답 텍스트
 */
export async function generateAIResponse(
  personaId: PersonaId,
  messages: Array<{ role: "user" | "assistant" | "system"; content: string }>,
  memorySummary?: string,
  ragContext?: string
): Promise<LlmResult> {
  const persona = getPersona(personaId);

  const memoryBlock = memorySummary
    ? `\n\n[장기기억 요약]\n${memorySummary}`
    : "";
  const ragBlock = ragContext ? `\n\n[안전 가이드 참고]\n${ragContext}` : "";

  const systemPrompt = `${persona.systemPrompt}${memoryBlock}${ragBlock}`;

  try {
    const result = await generateTextWithMeta({
      systemPrompt,
      messages: messages.filter((msg) => msg.role !== "system"),
      temperature: 0.7,
      maxOutputTokens: 1024,
    });
    return result;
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
