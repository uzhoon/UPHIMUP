export type UiStatusMessages = {
  auth: {
    heading: string;
    description: string;
    anonymousNote: string;
    anonymousLabel: string;
  };
  home: {
    headingLine1: string;
    headingLine2: string;
    subtitle: string;
    anonPrompt: string;
    footer: string;
  };
  resume: {
    checking: string;
    preparing: string;
    continue: string;
  };
  loading: {
    default: string;
  };
  endSession: {
    title: string;
    description: string;
    ending: string;
    confirm: string;
  };
  sessions: {
    loading: string;
  };
};

export const uiStatusMessages: UiStatusMessages = {
  auth: {
    heading: "지금 마음을 안전하게 펼칠 수 있는 공간",
    description:
      "로그인이나 익명 중 편한 방식을 선택하세요. 어떤 선택도 강요되지 않습니다.",
    anonymousNote: "익명 사용은 저장 가능한 세션 수에 제한이 있을 수 있어요.",
    anonymousLabel: "익명 사용자",
  },
  home: {
    headingLine1: "버티고 있었다고 생각했는데,",
    headingLine2: "어쩌면 누군가에게 업혀 있었을지도 몰라",
    subtitle: "오늘 어떤 대화를 시작해 볼까요?",
    anonPrompt: "누구와 대화할래?",
    footer: "모든 선택은 언제든지 변경할 수 있으며, 판단 없는 대화를 지향합니다.",
  },
  resume: {
    checking: "마지막에 대화한 친구를 찾고 있어요.",
    preparing: "잠깐만요, 이어갈 자리를 준비 중이에요.",
    continue: "그 대화로 부드럽게 이어갈게요.",
  },
  loading: {
    default: "잠시만 기다려주세요...",
  },
  endSession: {
    title: "대화를 마무리하시겠어요?",
    description: "언제든지 다시 돌아와서 대화를 이어갈 수 있어요.",
    ending: "종료 중...",
    confirm: "종료하기",
  },
  sessions: {
    loading: "목록 불러오는 중...",
  },
};
