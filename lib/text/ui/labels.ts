export type UiLabels = {
  auth: {
    startBadge: string;
    googleContinue: string;
    anonymousStart: string;
    login: string;
    anonymous: string;
    logout: string;
  };
  chat: {
    openSessionList: string;
    openSessionListAria: string;
    endChat: string;
    endChatAria: string;
    endChatConfirmAria: string;
    mentorChat: string;
    mentorChatAria: string;
    mentorStart: string;
    mentorStartAria: string;
    retry: string;
    mentorInboxTitle: string;
    mentorInboxSubtitle: string;
    mentorInboxRequester: string;
    mentorInboxMentor: string;
    mentorInboxLastMessage: string;
    mentorInboxAnonymous: string;
    mentorMode: string;
    mentorModeAria: string;
    mentorInboxConversationCount: string;
    close: string;
    cancel: string;
    chatStatus: string;
    protectedBadge: string;
    loadingAria: string;
    systemMessageAria: string;
    userMessageAria: string;
    aiMessageAria: string;
  };
  input: {
    formLabel: string;
    textareaLabel: string;
    sendLabel: string;
    placeholderDefault: string;
    placeholderChat: string;
  };
  persona: {
    toggleBasic: string;
    toggleEnneagram: string;
    resume: string;
  };
  session: {
    newChat: string;
    delete: string;
    loadMore: string;
  };
};

export const uiLabels: UiLabels = {
  auth: {
    startBadge: "시작하기",
    googleContinue: "Google로 계속하기",
    anonymousStart: "익명으로 시작하기",
    login: "로그인",
    anonymous: "익명",
    logout: "로그아웃",
  },
  chat: {
    openSessionList: "목록",
    openSessionListAria: "세션 목록 열기",
    endChat: "대화 종료",
    endChatAria: "대화 종료",
    endChatConfirmAria: "대화 종료 확인",
    mentorChat: "멘토와 대화",
    mentorChatAria: "멘토와 대화하기",
    mentorStart: "선택한 멘토와 대화하기",
    mentorStartAria: "선택한 멘토와 대화 시작",
    retry: "다시 시도",
    mentorInboxTitle: "멘토 대화함",
    mentorInboxSubtitle: "최근 멘토 대화를 확인해요.",
    mentorInboxRequester: "요청자",
    mentorInboxMentor: "멘토",
    mentorInboxLastMessage: "마지막 대화",
    mentorInboxAnonymous: "익명 사용자",
    mentorMode: "멘토모드",
    mentorModeAria: "멘토모드 진입",
    mentorInboxConversationCount: "대화",
    close: "닫기",
    cancel: "취소",
    chatStatus: "대화 중",
    protectedBadge: "보호 구간",
    loadingAria: "AI가 응답을 준비하고 있습니다",
    systemMessageAria: "시스템 메시지",
    userMessageAria: "사용자 메시지",
    aiMessageAria: "AI 메시지",
  },
  input: {
    formLabel: "메시지 입력",
    textareaLabel: "메시지 입력창",
    sendLabel: "메시지 전송",
    placeholderDefault: "메시지를 입력하세요...",
    placeholderChat: "지금 느끼는 감정을 편하게 적어주세요.",
  },
  persona: {
    toggleBasic: "기본 페르소나만 보기",
    toggleEnneagram: "더 많은 페르소나 보기 (애니어그램 기반)",
    resume: "기존 대화 이어가기",
  },
  session: {
    newChat: "새 대화 시작",
    delete: "삭제",
    loadMore: "더 보기",
  },
};
