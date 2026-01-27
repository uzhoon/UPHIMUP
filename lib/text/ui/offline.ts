export type OfflineConnectionTexts = {
  title: string;
  description: string;
  helperLine: string;
  selectPrompt: string;
  copyLabel: string;
  copiedLabel: string;
  options: string[];
  drafts: Record<string, string>;
};

export const offlineConnectionTexts: OfflineConnectionTexts = {
  title: "사람과 연결하기",
  description:
    "너를 약하다고 보는 게 아니라, 이건 혼자 들기엔 무거운 짐이라서 그래.",
  helperLine: "딱 한 명만 골라서 메시지 초안을 가져갈 수 있어요.",
  selectPrompt: "어떤 사람에게 연결할까요?",
  copyLabel: "초안 복사",
  copiedLabel: "복사됨",
  options: ["상담교사", "부모", "멘토", "담임"],
  drafts: {
    상담교사:
      "선생님, 요즘 학교에서 마음이 힘들어서요. 잠깐 10분만 이야기할 수 있을까요?",
    부모:
      "엄마(아빠), 요즘 제가 좀 지치는데 혼자 정리하기가 어려워요. 오늘/내일 잠깐 얘기 가능해요?",
    멘토:
      "멘토님, 요즘 마음이 복잡해서요. 짧게 10분 정도 이야기할 수 있을까요?",
    담임:
      "선생님, 요즘 학교생활이 조금 버거워요. 잠깐 이야기할 시간 괜찮으실까요?",
  },
};
