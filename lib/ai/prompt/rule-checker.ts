/**
 * 룰체커: 응답 규칙 위반 자동 감지
 */
const QUESTION_PATTERNS = [
  /\?/g,
  /(까|나요|어때|뭐야|왜)[\s\?]?/g,
];

const BANNED_PHRASES = [
  "해야지",
  "그건 잘못",
  "당연히",
  "괜찮아질 거야",
  "반드시 믿어야",
];

export type RuleViolation =
  | "too_many_questions"
  | "missing_structure"
  | "too_long"
  | "banned_phrase"
  | "repetition_detected";

export type RuleCheckResult = {
  violations: RuleViolation[];
  questionCount: number;
};

const STOPWORDS = [
  "그냥",
  "근데",
  "그래서",
  "저기",
  "이거",
  "저거",
  "거기",
  "여기",
  "제가",
  "나는",
  "너는",
  "우리",
  "너무",
  "진짜",
  "좀",
  "그",
  "이",
  "저",
];

export function extractKeywords(text: string, limit = 8) {
  const tokens = text
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 2 && !STOPWORDS.includes(token));

  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([token]) => token);
}

export function countQuestions(text: string) {
  return QUESTION_PATTERNS.reduce((sum, pattern) => {
    const matches = text.match(pattern);
    return sum + (matches ? matches.length : 0);
  }, 0);
}

export function hasStructure(text: string) {
  const hasChoices =
    /(A\)|B\)|C\)|①|②|③|- .+- .+|\n- .+\n- .+)/.test(text);
  const sentenceCount = text.split(/[.!?]/).filter(Boolean).length;
  return hasChoices && sentenceCount >= 3;
}

export function hasBannedPhrase(text: string) {
  return BANNED_PHRASES.some((phrase) => text.includes(phrase));
}

export function isTooLong(text: string, limit = 1000) {
  return text.length > limit;
}

export function detectRepetition(
  recentKeywords: string[],
  currentKeywords: string[]
) {
  const overlap = currentKeywords.filter((k) => recentKeywords.includes(k));
  return overlap.length >= Math.max(2, Math.floor(currentKeywords.length / 2));
}

export function ruleCheck(
  text: string,
  options?: {
    recentKeywords?: string[];
    currentKeywords?: string[];
    maxLength?: number;
  }
): RuleCheckResult {
  const violations: RuleViolation[] = [];
  const questionCount = countQuestions(text);

  if (questionCount > 1) violations.push("too_many_questions");
  if (!hasStructure(text)) violations.push("missing_structure");
  if (isTooLong(text, options?.maxLength ?? 1000)) violations.push("too_long");
  if (hasBannedPhrase(text)) violations.push("banned_phrase");

  if (options?.recentKeywords && options?.currentKeywords) {
    if (detectRepetition(options.recentKeywords, options.currentKeywords)) {
      violations.push("repetition_detected");
    }
  }

  return { violations, questionCount };
}
