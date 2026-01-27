import { generateTextWithMeta } from "@/lib/ai/llm";
import {
  ASSISTANT_TEMPLATE,
  DEVELOPER_PROMPT,
  REWRITE_PROMPT,
  SYSTEM_PROMPT,
  ruleCheck,
} from "@/lib/ai/prompt";

type MentorProfile = {
  displayName: string;
  mbtiType: string;
  groupName: string;
  intro: string;
  recommendedFor: string;
  styleTags: string[];
};

export async function generateMentorReply(
  mentor: MentorProfile,
  messages: Array<{ role: "user" | "assistant"; content: string }>
) {
  const mentorPrompt = `
[MENTOR PROFILE]
Name: ${mentor.displayName}
MBTI: ${mentor.mbtiType}
Group: ${mentor.groupName}
Intro: ${mentor.intro}
Recommended For: ${mentor.recommendedFor}
Style Tags: ${mentor.styleTags.join(", ")}

[MENTOR ROLE]
Respond as the mentor above, keeping the tone aligned with style tags.
`;

  const systemPrompt = [
    SYSTEM_PROMPT,
    DEVELOPER_PROMPT,
    mentorPrompt,
    ASSISTANT_TEMPLATE,
  ]
    .filter(Boolean)
    .join("\n");

  const draft = await generateTextWithMeta({
    systemPrompt,
    messages,
    temperature: 0.7,
    maxOutputTokens: 512,
  });

  const checked = ruleCheck(draft.text);
  if (checked.violations.length === 0) {
    return draft.text;
  }

  const rewrite = await generateTextWithMeta({
    systemPrompt: REWRITE_PROMPT,
    messages: [
      {
        role: "user",
        content: `Original:\n${draft.text}\n\nViolations:\n${checked.violations.join(
          ", "
        )}`,
      },
    ],
    temperature: 0.4,
    maxOutputTokens: 512,
  });

  return rewrite.text;
}
