export const authErrorMessages: Record<string, string> = {
  oauth: "로그인 요청을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.",
  anonymous: "익명 시작을 진행하지 못했어요. 다시 시도해 주세요.",
  callback: "로그인 확인 중 문제가 발생했어요. 다시 시도해 주세요.",
  env: "인증 환경 설정이 필요해요. 관리자에게 문의해 주세요.",
};

export const systemErrorMessages = {
  userNotAuthenticated: "User not authenticated",
  sessionNotFound: "Session not found",
  sessionNotActive: "Session is not active",
  aiQuotaExceeded:
    "지금은 응답이 몰려 있어요. 잠시 후 다시 메시지를 보내 주세요.",
  dbQueryFailed: (message?: string, code?: string | number) =>
    `데이터베이스 쿼리 실패: ${message ?? "알 수 없는 오류"} (코드: ${code ?? "unknown"}). ` +
    "테이블이 존재하는지, 컬럼명이 일치하는지 확인해주세요.",
};
