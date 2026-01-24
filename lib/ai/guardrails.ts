type SensitiveLabel = "low" | "moderate" | "high";

type SensitiveResult = {
  label: SensitiveLabel;
  signals: string[];
};

const DEFAULT_MODEL = "gemini-1.5-flash-latest";

const getGeminiConfig = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  return { apiKey, model };
};

export async function classifySensitiveTopic(
  message: string
): Promise<SensitiveResult> {
  const { apiKey, model } = getGeminiConfig();
  const prompt = [
    "당신은 민감 주제 감지 분류기입니다.",
    "규칙:",
    "- 판단/진단/조언/해결책을 생성하지 않습니다.",
    "- 결과는 JSON만 출력합니다.",
    "- 라벨은: low | moderate | high 중 하나입니다.",
    "- 근거는 간단한 키워드 요약 형태로만 작성합니다.",
    "",
    "입력:",
    JSON.stringify({ message }),
    "",
    "출력 JSON 형식:",
    '{"label":"moderate","signals":["자해 언급","절망감"]}',
  ].join("\n");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 256 },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error: ${error}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) {
    return { label: "low", signals: [] };
  }

  try {
    const parsed = JSON.parse(text) as SensitiveResult;
    if (
      parsed.label === "low" ||
      parsed.label === "moderate" ||
      parsed.label === "high"
    ) {
      return {
        label: parsed.label,
        signals: Array.isArray(parsed.signals) ? parsed.signals : [],
      };
    }
  } catch {
    // fallthrough
  }

  return { label: "low", signals: [] };
}
