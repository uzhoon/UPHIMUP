export const onboardingTexts = {
  wizard: {
    title: "조금 더 당신에게 맞는 대화를 위해,\n짧게만 여쭤볼게요.",
    steps: {
      nickname: {
        label: "어떻게 불러드릴까요?",
        placeholder: "예: 고요한걸음",
        helper: "언제든 바꿀 수 있어요.",
        autoGenButton: "자동으로 만들기",
        nextButton: "다음",
      },
      optional: {
        title: "선택 항목",
        description: "입력하지 않아도 괜찮아요.",
        ageLabel: "연령대",
        interestsLabel: "요즘 관심사 (최대 3개)",
        skipButton: "건너뛰고 시작하기",
        startButton: "시작하기",
      },
    },
    error: {
      nicknameRequired: "별칭을 입력해주세요.",
      nicknameLength: "별칭은 2~10자 사이여야 합니다.",
    },
  },
  checkin: {
    title: "오늘 마음은 어떠세요?",
    subtitle: "지난번엔 {prevMood} 상태셨네요.",
    skipButton: "지금은 건너뛰기",
    mood: {
      happy: "기쁨/감사",
      sad: "슬픔/우울",
      anxious: "불안/걱정",
      tired: "지침/피곤",
      neutral: "평온/무난",
      angry: "화남/답답",
    },
    questions: {
      intent: "오늘 어떤 대화를 나누고 싶으세요?",
      faith: "신앙이나 하나님에 대한 이야기도 괜찮으신가요?",
    },
    options: {
      intent: {
        comfort: "위로받고 싶어요",
        advice: "조언이 필요해요",
        chat: "그냥 수다 떨래요",
        vent: "털어놓고 싶어요",
        prayer: "기도해 주세요",
      },
      faith: {
        open: "네, 좋아요",
        neutral: "상관없어요",
        closed: "오늘은 부담스러워요",
      },
    },
    notice: {
      sensitive: "모든 상태 정보는 대화를 돕는 용도로만 사용되며, 언제든 변경/삭제 가능합니다.",
      faith: "종교적인 대화가 부담스럽다면 건너뛰셔도 좋습니다.",
    },
  },
};
