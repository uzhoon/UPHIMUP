/**
 * RAG tool-card 포맷 정의
 */
export type RagToolCard = {
  situation: string;
  one_liner: string;
  micro_action: string;
  choice_prompts: string[];
};

export type RagToolCardPayload = {
  tool_cards: RagToolCard[];
};

export const RAG_TOOL_CARD_FORMAT = `
{
  "tool_cards": [
    {
      "situation": "불안/시험 전",
      "one_liner": "불안이 커질수록 몸부터 안정시키면 생각도 따라 내려와요.",
      "micro_action": "4-6 호흡 3회",
      "choice_prompts": ["몸부터 가라앉히기", "생각 문장 바꾸기"]
    }
  ]
}
`;

/**
 * RAG 청크를 도구 카드 포맷(JSON 문자열)으로 변환
 */
export function buildRagToolCardsFromChunks(
  chunks: Array<{ content: string }>,
  overrides?: Partial<RagToolCard>
) {
  const toolCards: RagToolCard[] = chunks.map((chunk, index) => {
    const trimmed =
      chunk.content.length > 200
        ? `${chunk.content.slice(0, 200)}...`
        : chunk.content;
    return {
      situation: overrides?.situation ?? `안전 가이드 ${index + 1}`,
      one_liner: overrides?.one_liner ?? trimmed,
      micro_action: overrides?.micro_action ?? "4-6 호흡 3회",
      choice_prompts:
        overrides?.choice_prompts ?? ["몸부터 가라앉히기", "생각 문장 바꾸기"],
    };
  });

  return JSON.stringify({ tool_cards: toolCards }, null, 2);
}
