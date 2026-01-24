export type MemoryType =
  | "tone_preference"
  | "repeated_theme"
  | "sensitive_area"
  | "session_summary";

type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

const DEFAULT_EMBEDDING_MODEL = "text-embedding-004";

const getGeminiConfig = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }
  const embeddingModel =
    process.env.GEMINI_EMBEDDING_MODEL?.trim() || DEFAULT_EMBEDDING_MODEL;
  return { apiKey, embeddingModel };
};

const buildTranscript = (messages: ChatMessage[]) =>
  messages
    .map((msg) => `${msg.role.toUpperCase()}: ${msg.content}`)
    .join("\n");

async function requestLlm(prompt: string): Promise<string> {
  const { generateText } = await import("./llm");
  const text = await generateText({
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    maxOutputTokens: 512,
  });
  return text.trim();
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const { apiKey, embeddingModel } = getGeminiConfig();

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${embeddingModel}:embedContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text }] },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini embedding error: ${error}`);
  }

  const data = await response.json();
  const embedding = data.embedding?.values as number[] | undefined;

  if (!embedding) {
    throw new Error("No embedding returned from Gemini");
  }

  return embedding;
}

export async function generateRollingSummary(
  messages: ChatMessage[]
): Promise<{ type: MemoryType; content: string }> {
  const transcript = buildTranscript(messages);
  const prompt = [
    "다음 대화에서 장기기억 요약을 생성하세요.",
    "규칙:",
    "- 판단, 평가, 조언, 해결책을 포함하지 마세요.",
    "- 비판단적이고 차분한 톤으로 요약된 신호만 남기세요.",
    "- JSON만 출력하세요. 형식: {\"type\":\"...\",\"content\":\"...\"}",
    "- type은 tone_preference | repeated_theme | sensitive_area | session_summary 중 하나.",
    "- 특별한 신호가 없으면 session_summary를 선택하세요.",
    "",
    "대화:",
    transcript,
  ].join("\n");

  const responseText = await requestLlm(prompt);

  try {
    const parsed = JSON.parse(responseText) as {
      type?: MemoryType;
      content?: string;
    };
    const type = parsed.type ?? "session_summary";
    const content = parsed.content?.trim() ?? "";

    return {
      type:
        type === "tone_preference" ||
        type === "repeated_theme" ||
        type === "sensitive_area" ||
        type === "session_summary"
          ? type
          : "session_summary",
      content: content || "요약된 신호 없음",
    };
  } catch {
    return {
      type: "session_summary",
      content: responseText || "요약된 신호 없음",
    };
  }
}

export async function generatePersonaKeywords(
  messages: ChatMessage[]
): Promise<{ summary: string; keywords: string[] }> {
  const transcript = buildTranscript(messages);
  const prompt = [
    "다음 대화를 읽고 페르소나별 요약 키워드를 생성하세요.",
    "규칙:",
    "- 키워드는 3~7개, 명사 위주, 6자 이내.",
    "- 간단 요약은 20자 이내로 한 문장.",
    "- JSON만 출력하세요. 형식: {\"summary\":\"...\",\"keywords\":[\"...\"]}",
    "",
    "대화:",
    transcript,
  ].join("\n");

  const responseText = await requestLlm(prompt);

  try {
    const cleaned = responseText
      .replace(/```json/gi, "```")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(cleaned) as {
      summary?: string;
      keywords?: string[];
    };
    const summary = parsed.summary?.trim() ?? "";
    const keywords =
      parsed.keywords
        ?.map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 7) ?? [];

    const derivedSummary =
      summary || (keywords.length > 0 ? keywords.join(", ") : "");
    return {
      summary: derivedSummary || "요약 없음",
      keywords,
    };
  } catch {
    const cleaned = responseText
      .replace(/```json/gi, "```")
      .replace(/```/g, "")
      .replace(/"summary"\s*:\s*/gi, "")
      .replace(/"keywords"\s*:\s*/gi, "")
      .replace(/[{}\[\]"]/g, "")
      .trim();
    const fallbackKeywords = cleaned
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 5);
    const derivedSummary =
      cleaned || (fallbackKeywords.length > 0 ? fallbackKeywords.join(", ") : "");
    return {
      summary: derivedSummary || "요약 없음",
      keywords: fallbackKeywords,
    };
  }
}

export async function mergeSummaries(
  summaries: string[]
): Promise<string> {
  const prompt = [
    "아래 요약들을 하나의 장기기억 요약으로 병합하세요.",
    "규칙:",
    "- 판단, 평가, 조언, 해결책을 포함하지 마세요.",
    "- 비판단적이고 차분한 톤을 유지하세요.",
    "- 중복되는 내용은 간결하게 합치세요.",
    "- 결과는 한 단락 요약 텍스트만 출력하세요.",
    "",
    "요약 목록:",
    summaries.map((text, index) => `${index + 1}. ${text}`).join("\n"),
  ].join("\n");

  const responseText = await requestLlm(prompt);
  return responseText || "요약된 신호 없음";
}
