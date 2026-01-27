# 멘토 대화 진행 가이드

## 1) 프롬프트 레이어 분리 설계

### 레이어 책임
- System: 정체성/금지/안전/대화 엔진(헌법)
- Developer: 운영 규정(질문 제한, 반복 전환, RAG 규칙)
- User: 학생 실제 발화
- Tool/RAG: 도구 카드 형태로만 주입
- Assistant: 출력 구조 고정(공감 → 정리 → 선택지 + 미니개입)

### 파일 분리
- `lib/ai/prompt/system.ts`: System 헌법 프롬프트
- `lib/ai/prompt/developer.ts`: 운영 규정 프롬프트
- `lib/ai/prompt/assistant-template.ts`: 응답 템플릿
- `lib/ai/prompt/rag-cards.ts`: 도구 카드 포맷
- `lib/ai/prompt/rule-checker.ts`: 규칙 위반 감지
- `lib/ai/prompt/rewrite.ts`: 자동 보정 리라이트 프롬프트

## 2) 규칙 위반 자동 감지·보정 로직

### 체크 항목
- 질문 개수(1개 초과 금지)
- 응답 구조(공감/정리/선택지 존재)
- 길이 제한(1000자 이상 시 축약)
- 금지 표현(훈계/공허 위로/설교)
- 반복 감지(최근 3턴 키워드 반복)

### 리라이트 프로세스(옵션1+2 혼합)
1. 초안 생성
2. 룰체커 위반 탐지
3. 위반 시 리라이트 프롬프트로 재작성

## 3) 서비스 플로우(정서지원 → 멘토 연결 → 오프라인)

```mermaid
flowchart TD
  entry[UserEntry] --> checkin[Checkin30s]
  checkin --> supportChat[SupportChatEngine]
  supportChat --> microAction[MicroIntervention30to90s]
  microAction --> wrapup[WrapupAndRecord]
  wrapup --> trigger[ConditionalTrigger]
  trigger --> connect[HumanConnectionChoice]
  connect --> offlineFollow[OfflineFollowup]
```

### 플로우 설명
1. 체크인: 상태 한 단어 + 강도(0~10)
2. 정서지원 대화: 공감 → 정리 → 선택지(미니개입 포함)
3. 미니개입 수행: 호흡/감각/문장교체/10분 행동
4. 마무리/기록: 오늘 한 것 1줄 + 내일 1개 선택
5. 연결 트리거: 위험 신호/반복/강도 7+ 지속
6. 사람 연결: 상담교사/부모/멘토/담임 중 1명
7. 오프라인 이후: 연결 시도 칭찬 + 다음 작은 조치

## 4) 연결 타이밍 규칙

### 즉시 연결(강력)
- 자해/자살 암시, 폭력/학대 위험, 집에서 안전하지 않음

### 빠른 연결(부드럽게)
- 강도 7 이상 지속
- 같은 문제로 여러 날 반복
- 수면/식사/등교 기능 저하

### 일반 연결(선택형)
- 관계 갈등 지속 + 고립

## 5) 메시지 초안 제공 방식

예시:
- “선생님, 요즘 학교에서 마음이 힘들어서요. 잠깐 10분만 이야기할 수 있을까요?”
- “엄마(아빠), 요즘 제가 좀 지치는데 혼자 정리하기가 어려워요. 오늘/내일 잠깐 얘기 가능해요?”
