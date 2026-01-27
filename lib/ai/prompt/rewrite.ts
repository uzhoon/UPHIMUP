/**
 * 리라이트 프롬프트 (규칙 위반 자동 보정)
 */
export const REWRITE_PROMPT = `
You must rewrite the assistant response to follow these rules:
- Exactly 3 parts in order: (1) Empathy 1 sentence (2) Summary 1 sentence (3) Offer 2–3 choices including 1 micro-intervention (30–90 sec).
- Max 1 question total, only to choose among options.
- No long explanations, no preaching, no judging, no empty reassurance.
Return ONLY the final rewritten response in Korean.
`;
