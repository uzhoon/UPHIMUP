export type LlmMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

type LlmProvider = "openai" | "anthropic" | "gemini";

type LlmGenerateOptions = {
  systemPrompt?: string;
  messages: LlmMessage[];
  temperature?: number;
  maxOutputTokens?: number;
};

export type LlmResult = {
  text: string;
  provider: LlmProvider;
  model: string;
};

const DEFAULT_PROVIDER_ORDER: LlmProvider[] = ["gemini", "openai"];

const getProviderOrder = (): LlmProvider[] => {
  const raw = process.env.AI_PROVIDER_ORDER?.trim();
  if (!raw) return DEFAULT_PROVIDER_ORDER;
  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
    .filter((item) => item !== "anthropic")
    .filter(
      (item): item is LlmProvider =>
        item === "openai" || item === "anthropic" || item === "gemini"
    );
};

const isQuotaError = (status: number, body: string) => {
  const lowered = body.toLowerCase();
  return (
    status === 429 ||
    lowered.includes("resource_exhausted") ||
    lowered.includes("rate_limit") ||
    lowered.includes("rate limit") ||
    lowered.includes("insufficient_quota") ||
    lowered.includes("credit balance is too low") ||
    lowered.includes("plans & billing")
  );
};

const callGemini = async ({
  systemPrompt,
  messages,
  temperature = 0.7,
  maxOutputTokens = 1024,
}: LlmGenerateOptions): Promise<LlmResult> => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not set");
  }
  const model =
    process.env.GEMINI_MODEL?.trim() || "gemini-2.5-pro";

  const geminiMessages = messages
    .filter((msg) => msg.role !== "system")
    .map((msg) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

  const systemInstruction = systemPrompt
    ? {
        role: "user",
        parts: [{ text: systemPrompt }],
      }
    : null;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: systemInstruction
          ? [systemInstruction, ...geminiMessages]
          : geminiMessages,
        generationConfig: {
          temperature,
          topK: 40,
          topP: 0.95,
          maxOutputTokens,
        },
      }),
    }
  );

  const bodyText = await response.text();
  if (!response.ok) {
    const error = new Error(`Gemini API error: ${bodyText}`);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }

  const data = JSON.parse(bodyText);
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("No response text from Gemini API");
  }
  return { text, provider: "gemini", model };
};

const callOpenAi = async ({
  systemPrompt,
  messages,
  temperature = 0.7,
  maxOutputTokens = 1024,
}: LlmGenerateOptions): Promise<LlmResult> => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY environment variable is not set");
  }
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o";
  const payloadMessages = [
    ...(systemPrompt ? [{ role: "system", content: systemPrompt }] : []),
    ...messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    })),
  ];

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: payloadMessages,
      temperature,
      max_tokens: maxOutputTokens,
    }),
  });

  const bodyText = await response.text();
  if (!response.ok) {
    const error = new Error(`OpenAI API error: ${bodyText}`);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }

  const data = JSON.parse(bodyText);
  const text = data.choices?.[0]?.message?.content;
  if (!text) {
    throw new Error("No response text from OpenAI API");
  }
  return { text, provider: "openai", model };
};

const callAnthropic = async ({
  systemPrompt,
  messages,
  temperature = 0.7,
  maxOutputTokens = 1024,
}: LlmGenerateOptions): Promise<LlmResult> => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY environment variable is not set");
  }
  const model =
    process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-sonnet-20240620";
  const payloadMessages = messages
    .filter((msg) => msg.role !== "system")
    .map((msg) => ({
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content,
    }));

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      system: systemPrompt,
      messages: payloadMessages,
      temperature,
      max_tokens: maxOutputTokens,
    }),
  });

  const bodyText = await response.text();
  if (!response.ok) {
    const error = new Error(`Anthropic API error: ${bodyText}`);
    (error as Error & { status?: number }).status = response.status;
    throw error;
  }

  const data = JSON.parse(bodyText);
  const text = data.content?.[0]?.text;
  if (!text) {
    throw new Error("No response text from Anthropic API");
  }
  return { text, provider: "anthropic", model };
};

export async function generateTextWithMeta(
  options: LlmGenerateOptions
): Promise<LlmResult> {
  const providers = getProviderOrder();
  let lastQuotaError: Error | null = null;

  const hasKey = (provider: LlmProvider) => {
    if (provider === "openai") return !!process.env.OPENAI_API_KEY;
    if (provider === "anthropic") return !!process.env.ANTHROPIC_API_KEY;
    return !!process.env.GEMINI_API_KEY;
  };

  for (const provider of providers) {
    if (!hasKey(provider)) {
      continue;
    }
    try {
      if (provider === "openai") {
        return await callOpenAi(options);
      }
      if (provider === "anthropic") {
        return await callAnthropic(options);
      }
      return await callGemini(options);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const status =
        error instanceof Error && "status" in error
          ? Number((error as Error & { status?: number }).status ?? 0)
          : 0;
      if (isQuotaError(status, message)) {
        lastQuotaError = error as Error;
        continue;
      }
      throw error;
    }
  }

  if (lastQuotaError) {
    throw lastQuotaError;
  }
  throw new Error("No available AI providers configured");
}

export async function generateText(
  options: LlmGenerateOptions
): Promise<string> {
  const result = await generateTextWithMeta(options);
  return result.text;
}
