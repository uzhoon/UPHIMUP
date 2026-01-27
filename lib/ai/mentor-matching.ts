import { Mentor } from "@/lib/db/schema/mentors";
import { StyleTag, NEED_TYPE_TO_TAGS, NeedType, STYLE_TAGS } from "./mentor-tags";
import { generateTextWithMeta } from "./llm";

// --- Types ---

export type UserMessage = {
  role: "user";
  content: string;
};

export type UserFeatures = {
  emotional_state: string[]; // ["지침", "불안", ...]
  need_type: NeedType[]; // ["공감", "해결", ...]
  conversation_preference: {
    directness_ok: boolean;
    energy_level_preference: "차분" | "보통" | "활기";
  };
  topics: string[]; // ["진로", "관계", ...]
  evidence: string[]; // Summarized evidence sentences
};

export type ScoredMentor = {
  mentor: Mentor;
  rawScore: number;
};

export type MatchResult = {
  mentor: Mentor;
  matchPercent: number;
  reasons: string[];
};

// --- Task 2.1: User Message Filtering Utility ---

export function extractUserMessages(
  messages: Array<{ role: string; content: string }>
): UserMessage[] {
  return messages
    .filter((msg) => msg.role === "user")
    .map((msg) => ({ role: "user" as const, content: msg.content }));
}

// --- Task 2.2: User Feature Extraction Logic ---

const DEFAULT_FEATURES: UserFeatures = {
  emotional_state: ["평온"],
  need_type: ["공감"],
  conversation_preference: {
    directness_ok: true,
    energy_level_preference: "보통",
  },
  topics: [],
  evidence: [],
};

export async function extractUserFeatures(
  userMessages: UserMessage[]
): Promise<UserFeatures> {
  if (userMessages.length <= 1) {
    return DEFAULT_FEATURES;
  }

  const combinedText = userMessages.map((m) => m.content).join("\n");
  
  // Use Gemini 2.0 Flash (or configured model) for extraction
  // Fallback chain is handled by generateTextWithMeta

  const systemPrompt = `
You are an expert psychological counselor assistant.
Analyze the user's conversation messages and extract key psychological features into a JSON format.

JSON Schema:
{
  "emotional_state": ["string"], // Choose 1-2 from: "지침", "불안", "우울", "평온", "혼란", "분노", "외로움"
  "need_type": ["string"], // Choose 1-3 from: "공감", "해결", "루틴회복", "동기부여", "관계회복", "환기", "정리/분석"
  "conversation_preference": {
    "directness_ok": boolean, // True if user seems okay with direct advice, False if sensitive/fragile
    "energy_level_preference": "string" // "차분", "보통", "활기"
  },
  "topics": ["string"], // E.g., "학교부적응", "친구관계", "성적", "진로", "자존감", "가정", "수면/생활리듬"
  "evidence": ["string"] // 1-2 sentences summarizing the evidence for these features (do NOT quote directly)
}

Rules:
1. Output ONLY valid JSON.
2. If uncertain, assume "평온", "공감", "보통".
3. evidence must be a summary, not a direct quote.
`;

  try {
    const response = await generateTextWithMeta({
      systemPrompt,
      messages: [{ role: "user", content: `User Messages:\n${combinedText}` }],
      maxOutputTokens: 1024,
      temperature: 0.1, // Low temperature for deterministic output
    });

    let jsonStr = response.text.trim();
    // Clean up markdown code blocks if present
    if (jsonStr.startsWith("```")) {
      jsonStr = jsonStr.replace(/^```(json)?/, "").replace(/```$/, "");
    }

    const features = JSON.parse(jsonStr) as UserFeatures;
    return features;
  } catch (error) {
    console.warn("LLM feature extraction failed, falling back to rule-based:", error);
    return extractFeaturesRuleBased(combinedText);
  }
}

function extractFeaturesRuleBased(text: string): UserFeatures {
  const features = { ...DEFAULT_FEATURES };
  
  // Simple keyword matching
  if (text.includes("힘들") || text.includes("지쳐") || text.includes("피곤")) {
    features.emotional_state = ["지침"];
    features.need_type = ["공감", "루틴회복"];
  } else if (text.includes("불안") || text.includes("걱정") || text.includes("무서")) {
    features.emotional_state = ["불안"];
    features.need_type = ["공감", "해결"];
  } else if (text.includes("화나") || text.includes("짜증")) {
    features.emotional_state = ["분노"];
    features.need_type = ["공감", "환기"];
  } else if (text.includes("우울") || text.includes("슬퍼")) {
    features.emotional_state = ["우울"];
    features.need_type = ["공감"];
  }

  if (text.includes("해결") || text.includes("방법") || text.includes("어떻게")) {
    if (!features.need_type.includes("해결")) features.need_type.push("해결");
  }

  return features;
}

// --- Task 2.3: Mentor Matching Scoring Logic ---

export function calculateMentorScores(
  userFeatures: UserFeatures,
  mentors: Mentor[]
): ScoredMentor[] {
  return mentors
    .filter((m) => m.isActive) // Filter active mentors first
    .map((mentor) => {
      let score = 0;
      const mentorTags = (mentor.styleTags as string[]) || [];

      // 1. Need Type Match (+3 per matching tag)
      userFeatures.need_type.forEach((need) => {
        const targetTags = NEED_TYPE_TO_TAGS[need] || [];
        targetTags.forEach((tag) => {
          if (mentorTags.includes(tag)) {
            score += 3;
          }
        });
      });

      // 2. Emotional State Adjustment
      const emotions = userFeatures.emotional_state;
      if (emotions.includes("우울") || emotions.includes("무거움")) {
        if (
          mentorTags.includes("공감") ||
          mentorTags.includes("정서지지") ||
          mentorTags.includes("부드러움")
        ) {
          score += 5;
        }
      }
      if (emotions.includes("불안")) {
        if (
          mentorTags.includes("차분함") || // Note: '차분함' might not be in standard STYLE_TAGS. 
          mentorTags.includes("경청") || // '경청' is standard
          mentorTags.includes("분석정리") // standard
        ) {
          score += 4;
        }
      }
      if (emotions.includes("지침")) {
        if (
          mentorTags.includes("루틴회복") ||
          mentorTags.includes("여유") ||
          mentorTags.includes("따뜻함")
        ) {
          score += 4;
        }
      }

      // 3. Directness Preference
      if (!userFeatures.conversation_preference.directness_ok) {
        if (mentorTags.includes("직설")) {
          score -= 10;
        }
      }

      // 4. Topics Bonus
      const topics = userFeatures.topics;
      if (topics.includes("학교부적응") || topics.includes("친구관계")) {
        if (mentorTags.includes("관계회복") || mentorTags.includes("공감")) {
          score += 4;
        }
      }
      if (topics.includes("진로")) {
        if (mentorTags.includes("로드맵") || mentorTags.includes("장기플랜")) {
          score += 3;
        }
      }

      // 5. Contra Tags logic (simplified)
      const prefEnergy = userFeatures.conversation_preference.energy_level_preference;
      if (prefEnergy === "차분" && mentor.toneProfile === "energetic") {
         score -= 3;
      }
      if (prefEnergy === "활기" && mentor.toneProfile === "calm") {
         score -= 3;
      }

      return { mentor, rawScore: score };
    });
}

// --- Task 2.4: Match Percentage Calculation ---

export function calculateMatchPercentages(
  scoredMentors: ScoredMentor[]
): Array<{ mentor: Mentor; matchPercent: number }> {
  const sorted = [...scoredMentors].sort((a, b) => b.rawScore - a.rawScore);
  const top3 = sorted.slice(0, 3);

  if (top3.length === 0) return [];

  const maxScore = top3[0].rawScore;
  const minScore = top3[top3.length - 1].rawScore;
  const scoreRange = maxScore - minScore || 1;

  const ranges = [
    { min: 90, max: 96 },
    { min: 87, max: 93 },
    { min: 85, max: 91 },
  ];

  const percentages = top3.map((item, index) => {
    const range = ranges[index] || { min: 80, max: 84 }; 
    let ratio = 0;
    if (scoreRange > 0) {
        ratio = (item.rawScore - minScore) / scoreRange;
    }
    if (maxScore === minScore) ratio = 1.0;

    const percent = Math.round(range.min + (range.max - range.min) * ratio);
    return { mentor: item.mentor, matchPercent: percent };
  });

  // Ensure +1 gap rule
  if (percentages.length >= 2) {
    if (percentages[0].matchPercent <= percentages[1].matchPercent) {
      percentages[1].matchPercent = percentages[0].matchPercent - 1;
    }
  }
  if (percentages.length >= 3) {
    if (percentages[1].matchPercent <= percentages[2].matchPercent) {
      percentages[2].matchPercent = percentages[1].matchPercent - 1;
    }
  }

  return percentages.filter((p) => p.matchPercent >= 85);
}

// --- Task 2.5: Recommendation Reason Generation ---

export async function generateRecommendationReasons(
  userFeatures: UserFeatures,
  mentor: Mentor
): Promise<string[]> {
  const systemPrompt = `
You are a thoughtful mentor recommender.
Generate 2-3 short sentences (in Korean) explaining why this mentor is a good match for the user.

Rules:
1. Use ONLY observational language ("~해 보여요", "~일 수 있어요").
2. DO NOT use diagnostic or definitive language ("~입니다", "~해야 합니다").
3. DO NOT directly quote the user's messages. Summarize the context.
4. Connect 1-2 user features (emotion, need, or topic) with the mentor's style tags.
5. Output valid JSON array of strings: ["reason1", "reason2", "reason3"].

User Features:
${JSON.stringify(userFeatures, null, 2)}

Mentor:
Name: ${mentor.displayName}
Style Tags: ${(mentor.styleTags as string[]).join(", ")}
`;

  try {
    const response = await generateTextWithMeta({
      systemPrompt,
      messages: [{ role: "user", content: "Generate reasons." }],
      maxOutputTokens: 512,
      temperature: 0.7,
    });

    let jsonStr = response.text.trim();
    if (jsonStr.startsWith("```")) {
      jsonStr = jsonStr.replace(/^```(json)?/, "").replace(/```$/, "");
    }

    const reasons = JSON.parse(jsonStr);
    if (Array.isArray(reasons) && reasons.every(r => typeof r === 'string')) {
       // Validate against forbidden terms
       const safeReasons = reasons.map(r => {
          if (r.includes("입니다") || r.includes("합니다")) {
             return r.replace(/입니다/g, "일 것 같아요").replace(/합니다/g, "할 수 있어요");
          }
          return r;
       });
       return safeReasons.slice(0, 3);
    }
    throw new Error("Invalid format");
  } catch (error) {
    console.warn("LLM reason generation failed, falling back to templates:", error);
    return generateReasonsTemplate(userFeatures, mentor);
  }
}

function generateReasonsTemplate(userFeatures: UserFeatures, mentor: Mentor): string[] {
  const reasons: string[] = [];
  const tags = (mentor.styleTags as string[]);
  const mainTag = tags[0] || "따뜻함";
  
  if (userFeatures.emotional_state.length > 0) {
    const emotion = userFeatures.emotional_state[0];
    reasons.push(`현재 ${emotion}한 마음이신 것 같아 보여요.`);
    reasons.push(`${mentor.displayName}님은 ${mainTag}으로 다가갈 수 있는 멘토예요.`);
  } else if (userFeatures.need_type.length > 0) {
    const need = userFeatures.need_type[0];
    reasons.push(`${need}이 필요해 보이시는데, ${mentor.displayName}님이 도움이 될 수 있어요.`);
  } else {
    reasons.push(`${mentor.displayName}님의 ${mainTag} 스타일이 잘 맞을 것 같아요.`);
  }
  
  return reasons;
}
