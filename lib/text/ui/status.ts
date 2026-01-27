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
  mentor: {
    statusIdle: string;
    statusWaiting: string;
    statusReplied: string;
    statusError: string;
    statusClosed: string;
    recommendationNotice: string;
    recommendationLoading: string;
    recommendationError: string;
    conversationLoadError: string;
    messageSendError: string;
    inboxGuide: string;
    urgentPopupTitle: string;
    urgentPopupBody: string;
    urgentPopupCta: string;
    chatLoadRequester: string;
    chatLoadMentor: string;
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
  mentor: {
    statusIdle: "대기 중",
    statusWaiting: "답변 준비 중",
    statusReplied: "답변 도착",
    statusError: "응답 오류",
    statusClosed: "대화 종료",
    recommendationNotice: "이 추천은 현재 대화(사용자 이야기)를 바탕으로 분석되었습니다",
    recommendationLoading: "대화 내용을 분석하여 멘토를 찾고 있어요...",
    recommendationError: "멘토를 추천하는 중에 문제가 발생했어요. 잠시 후 다시 시도해주세요.",
    conversationLoadError: "멘토 대화를 불러오지 못했어요.",
    messageSendError: "메시지 전송에 실패했어요.",
    inboxGuide:
      "상태 점 기준: 안읽음 1시간 이상/읽음 후 미답변 10분 이상은 우선 확인해 주세요.",
    urgentPopupTitle: "긴급 대화 알림",
    urgentPopupBody:
      "우울/충동 등 위험 신호가 포함된 대화가 있어요. 먼저 확인해 주세요.",
    urgentPopupCta: "지금 확인하기",
    chatLoadRequester: "멘토와의 대화를 다시 불러오고 있어요.",
    chatLoadMentor: "요청자의 대화 내용을 불러오는 중이에요.",
  },
};
