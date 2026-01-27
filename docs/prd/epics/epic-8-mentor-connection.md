# Epic 8: 멘토 연결 시스템 (MBTI 기반 매칭)

**목표**: 사용자의 대화 내용을 분석하여 MBTI 기반으로 가장 잘 맞는 멘토 Top3를 추천하고 연결할 수 있는 시스템을 제공한다.

**예상 스토리 수**: 15개

---

## 1. 공통 구현 가이드

### 1.1 핵심 원칙
- 멘토 연결은 "선택 가능한 옵션"으로만 제공한다.
- 멘토가 상담/치료가 아님을 분명히 한다.
- **사용자 대화 내용(사용자 메시지만)을 기반으로 매칭한다.**
  - `role === 'user'`만 사용 (시스템/멘토/assistant 발화 제외)
  - 서버에서 user만 필터링하는 유틸 함수 1개로 고정
- 매칭율은 85% 이상만 표시하며, **최소 1포인트 간격**을 보장한다.
  - 1위: 90~96%, 2위: 87~93%, 3위: 85~91% 범위
  - **p1 >= p2 + 1, p2 >= p3 + 1** 조건 필수
- 추천 사유는 **관찰 기반 표현만** 사용 (단정 금지)
  - "~해 보여요 / ~일 수 있어요" 형식
  - 사용자 발화 직접 인용 금지
  - 2~3문장 (줄바꿈은 UI에서 처리)

### 1.2 데이터 모델
- **mentors**: 16개 MBTI 유형별 멘토 프로필 저장
- **mentor_matching_logs**: 매칭 결과 로깅 (**P0 필수**)

### 1.3 매칭 로직
- 사용자 메시지(`role === 'user'`)에서 특징 추출
- 각 멘토의 style_tags와 사용자 특징 비교하여 스코어링
- 상위 3명 선택 후 매칭율 계산 및 추천 사유 생성

### 1.4 표준 태그 시스템
- `lib/ai/mentor-tags.ts`에 표준 태그 상수 정의
- STYLE_TAGS, NEED_TYPES, 매핑 테이블 포함
- Seed에서만 사용하도록 강제

---

## 2. 스토리 목록

### US-MEN-001: 멘토 DB 스키마 및 마이그레이션
**목표**: mentors 테이블과 mentor_matching_logs 테이블을 생성한다.

**범위**:
- Drizzle ORM 스키마 정의
- 마이그레이션 파일 생성 및 적용

**Priority**: **P0**

**기술적 세부사항**:
- `lib/db/schema/mentors.ts`: mentors 테이블 스키마 정의
- `lib/db/schema/mentor_matching_logs.ts`: mentor_matching_logs 테이블 스키마 정의
- `code` 필드는 unique 제약으로 upsert 기준으로 사용
- `style_tags`는 `text[]` 타입 (PostgreSQL 배열)
- `user_features`, `candidates`, `top3`는 `jsonb` 타입

**Acceptance Criteria**:
- [ ] mentors 테이블이 생성되었다 (id, code unique, display_name, mbti_type, group_name, keywords, intro, recommended_for, style_tags, tone_profile, contra_tags, opening_message, is_active, sort_order 등).
- [ ] mentor_matching_logs 테이블이 생성되었다 (**P0 필수**).
- [ ] 외래키 관계가 올바르게 설정되었다.
- [ ] 마이그레이션이 성공적으로 적용되었다.

---

### US-MEN-002: 표준 태그 상수 정의
**목표**: style_tags 표준 목록을 상수 파일로 고정한다.

**범위**:
- `lib/ai/mentor-tags.ts` 생성
- STYLE_TAGS, NEED_TYPES 상수 정의
- need_type → tag weight 매핑 테이블

**Priority**: **P0**

**기술적 세부사항**:
- STYLE_TAGS: 약 40개 표준 스타일 태그 목록 (예: "공감", "정서지지", "해결중심", "직설" 등)
- NEED_TYPES: 7개 필요 유형 목록 (예: "공감", "해결", "루틴회복", "동기부여", "관계회복", "환기", "정리/분석")
- 매핑 테이블: `NEED_TYPE_TO_TAGS: Record<NeedType, StyleTag[]>` 형식
- TypeScript 타입 정의: `type StyleTag = typeof STYLE_TAGS[number]`, `type NeedType = typeof NEED_TYPES[number]`

**Acceptance Criteria**:
- [ ] STYLE_TAGS 표준 목록이 정의되었다 (약 40개).
- [ ] NEED_TYPES 표준 목록이 정의되었다 (7개).
- [ ] 매핑 테이블이 구현되었다 (`NEED_TYPE_TO_TAGS`).
- [ ] Seed 스크립트에서만 사용하도록 강제되었다 (import 경로 제한).
- [ ] TypeScript 타입이 올바르게 정의되었다.

---

### US-MEN-003: 멘토 Seed 데이터 삽입 (Idempotent)
**목표**: 16개 MBTI 유형별 멘토 프로필을 DB에 일괄 삽입한다.

**범위**:
- 16개 MBTI 유형별 멘토 데이터 준비
- Seed 스크립트 작성 (upsert 방식)
- 재실행 안전성 보장

**Priority**: **P0**

**기술적 세부사항**:
- 16개 MBTI 유형: INFP, INFJ, ENFJ, ENFP, INTJ, INTP, ENTJ, ENTP, ISTJ, ISFJ, ESTJ, ESFJ, ISTP, ISFP, ESTP, ESFP
- 각 멘토 데이터 구조:
  ```typescript
  {
    code: "MBTI_INFP",
    display_name: "상처 치유자",
    mbti_type: "INFP",
    group_name: "Diplomats",
    keywords: ["공감", "치유", "이해"],
    intro: "상처받은 마음을 따뜻하게 감싸는 멘토입니다.",
    recommended_for: "감정적 지지가 필요한 분",
    style_tags: ["공감", "정서지지", "비판없음", "섬세함", "느린페이스"], // 표준 목록에서만 선택
    tone_profile: "warm",
    contra_tags: ["직설", "강요"],
    opening_message: "안녕하세요. 편하게 이야기해주세요.",
    is_active: true,
    sort_order: 1
  }
  ```
- Upsert 구현: Drizzle의 `onConflictDoUpdate` 사용 또는 수동 upsert 로직

**Acceptance Criteria**:
- [ ] 16개 MBTI 유형 모두에 대한 멘토 데이터가 삽입되었다.
- [ ] 각 멘토마다 style_tags가 표준 목록에서 선택되었다.
- [ ] is_active=true로 설정되었다.
- [ ] **Seed는 upsert로 구현되어 재실행 시 안전하다.**
- [ ] code 기준으로 중복 방지된다.
- [ ] Seed 스크립트 실행 시 에러 없이 완료된다.

---

### US-MEN-004: 사용자 메시지 필터링 유틸
**목표**: match API에서 user messages만 추출하는 유틸 함수를 고정한다.

**범위**:
- `lib/ai/mentor-matching.ts`에 `extractUserMessages()` 함수
- `role === 'user'`만 필터링

**Priority**: **P0**

**기술적 세부사항**:
- 함수 시그니처:
  ```typescript
  export function extractUserMessages(
    messages: Array<{ role: string; content: string }>
  ): Array<{ role: 'user'; content: string }>
  ```
- 필터링 규칙: `role === 'user'`만 반환, 나머지(`system`, `assistant`, `mentor` 등)는 모두 제외
- 타입 안전성: 반환 타입이 `role: 'user'`로 고정되어 타입 안전성 보장
- 사용 위치: `app/api/mentors/match/route.ts`에서만 사용

**Acceptance Criteria**:
- [ ] `extractUserMessages(messages)` 함수가 구현되었다.
- [ ] `role === 'user'`만 반환한다.
- [ ] 시스템/멘토/assistant 발화는 제외된다.
- [ ] match API에서 이 함수만 사용한다.
- [ ] 타입 안전성이 보장된다.

---

### US-MEN-005: 멘토 매칭 API Stub
**목표**: 임시로 하드코딩된 Top3를 반환하는 API stub을 만든다.

**범위**:
- `app/api/mentors/match/route.ts` 생성
- 임시 하드코딩 Top3 반환
- 입력 검증

**Priority**: **P0**

**기술적 세부사항**:
- API 엔드포인트: `POST /api/mentors/match`
- 입력 스키마:
  ```typescript
  {
    conversationId: string;
    userId?: string;
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>;
  }
  ```
- 출력 스키마:
  ```typescript
  {
    top3: Array<{
      mentorId: string;
      mbtiType: string;
      displayName: string;
      groupName: string;
      styleTags: string[];
      matchPercent: number;
      reasons: string[];
    }>;
    userFeatures: object;
  }
  ```
- 임시 응답: 하드코딩된 3개 멘토 데이터 반환 (매칭율 규칙 준수: 92%, 89%, 86%)

**Acceptance Criteria**:
- [ ] POST /api/mentors/match 엔드포인트가 생성되었다.
- [ ] 임시로 하드코딩된 Top3를 반환한다.
- [ ] 입력 검증이 구현되었다 (conversationId, messages 필수).
- [ ] UI 버튼 연결 테스트가 가능하다.
- [ ] 응답 스키마가 올바르다.

---

### US-MEN-006: 사용자 특징 추출 로직
**목표**: 사용자 메시지만 분석하여 특징(emotional_state, need_type, topics 등)을 추출한다.

**범위**:
- `extractUserFeatures()` 함수 구현
- LLM 기반 특징 추출 (fallback: 규칙 기반)
- 메시지 부족 시 기본값 반환

**Priority**: **P0**

**기술적 세부사항**:
- 함수 시그니처:
  ```typescript
  export async function extractUserFeatures(
    userMessages: Array<{ role: 'user'; content: string }>
  ): Promise<UserFeatures>
  ```
- LLM 프롬프트 구조:
  ```
  사용자의 대화 메시지를 분석하여 다음 JSON 형식으로 특징을 추출하세요:
  {
    "emotional_state": ["지침", "불안", "우울", "평온", "혼란", "분노", "외로움"] 중 1~2개,
    "need_type": ["공감", "해결", "루틴회복", "동기부여", "관계회복", "환기", "정리/분석"] 중 1~3개,
    "conversation_preference": {
      "directness_ok": boolean,
      "energy_level_preference": "차분" | "보통" | "활기"
    },
    "topics": ["학교부적응", "친구관계", "성적", "진로", "자존감", "가정", "수면/생활리듬"] 등,
    "evidence": ["요약된 근거 문장 1", "요약된 근거 문장 2"]
  }
  ```
- 규칙 기반 Fallback:
  - 키워드 매칭으로 기본값 반환
  - 예: "힘들어", "지쳐" → emotional_state: ["지침"]
  - 예: "조언", "해결" → need_type: ["해결"]
- 기본값 (메시지 부족 시):
  ```typescript
  {
    emotional_state: ["평온"],
    need_type: ["공감"],
    conversation_preference: { directness_ok: true, energy_level_preference: "보통" },
    topics: [],
    evidence: []
  }
  ```

**Acceptance Criteria**:
- [ ] `extractUserMessages()`로 필터링된 메시지만 사용한다.
- [ ] emotional_state, need_type, conversation_preference, topics, evidence를 추출한다.
- [ ] 결과가 JSON 스키마에 맞게 반환된다.
- [ ] 메시지가 1개 이하일 때 기본값을 반환한다.
- [ ] **LLM 실패 시 규칙 기반 fallback이 동작한다.**
- [ ] LLM 응답 파싱 시 에러 처리가 구현되었다.

---

### US-MEN-007: 멘토 매칭 스코어링 로직
**목표**: 사용자 특징과 멘토 style_tags를 비교하여 매칭 스코어를 계산한다.

**범위**:
- 스코어링 알고리즘 구현
- need_type 일치, emotional_state 보정, directness_ok 체크, topics 기반 가산점 등
- **is_active=true만 후보로 사용**

**Priority**: **P0**

**기술적 세부사항**:
- 함수 시그니처:
  ```typescript
  export function calculateMentorScores(
    userFeatures: UserFeatures,
    mentors: Mentor[]
  ): Array<{ mentor: Mentor; rawScore: number }>
  ```
- 스코어링 규칙:
  1. **need_type 일치**: 태그당 +3점
     - 사용자의 need_type과 매핑 테이블을 통해 연결된 style_tags가 멘토에 있으면 +3점
  2. **emotional_state 보정**:
     - "우울"/"무거움" → 공감/정서지지/부드러움 태그 가산 +5점
     - "불안" → 차분함/경청/정리 태그 가산 +4점
     - "지침" → 루틴회복/부담없는 대화 태그 가산 +4점
  3. **directness_ok=false**: 직설 태그 멘토 감점 -10점
  4. **topics 기반 가산점**:
     - "학교부적응"/"친구관계" → 관계회복/공감 태그 가산 +4점
     - "진로" → 로드맵/장기플랜 태그 가산 +3점
  5. **contra_tags 충돌**: 사용자 특징과 충돌하는 태그가 있으면 -5점
- 필터링: `mentors.filter(m => m.is_active)` 먼저 적용

**Acceptance Criteria**:
- [ ] 각 멘토마다 rawScore가 계산된다.
- [ ] **is_active=true인 멘토만 후보로 사용된다.**
- [ ] need_type 일치 시 태그당 +3점 가산된다.
- [ ] emotional_state에 따른 보정이 적용된다.
- [ ] directness_ok=false일 때 직설 태그 멘토가 감점된다.
- [ ] topics 기반 가산점이 적용된다.
- [ ] contra_tags 충돌 시 감점된다.
- [ ] rawScore는 정수로 반환된다.

---

### US-MEN-008: 매칭율(%) 계산 및 정규화 (역전 방지 강화)
**목표**: rawScore를 기반으로 매칭율을 계산하고 규칙에 맞게 정규화한다.

**범위**:
- 매칭율 계산 로직
- 1위: 90~96%, 2위: 87~93%, 3위: 85~91% 범위 적용
- **+1 간격 보장 (p1 >= p2 + 1, p2 >= p3 + 1)**

**Priority**: **P0**

**기술적 세부사항**:
- 함수 시그니처:
  ```typescript
  export function calculateMatchPercentages(
    scoredMentors: Array<{ mentor: Mentor; rawScore: number }>
  ): Array<{ mentor: Mentor; matchPercent: number }>
  ```
- 계산 로직:
  1. rawScore 기준으로 내림차순 정렬
  2. 상위 3명 선택
  3. rawScore 범위 계산: `maxScore - minScore` (최소 1)
  4. 각 순위별 범위 내에서 rawScore 비율에 따라 위치 결정:
     - 1위: 90 + (96-90) * ratio (ratio는 항상 1.0)
     - 2위: 87 + (93-87) * ratio (ratio는 (score2 - minScore) / range)
     - 3위: 85 + (91-85) * ratio (ratio는 (score3 - minScore) / range)
  5. 정수로 반올림: `Math.round()`
  6. +1 간격 보장:
     ```typescript
     if (p1 <= p2) p2 = p1 - 1;
     if (p2 <= p3) p3 = p2 - 1;
     ```
  7. 85% 미만 필터링

**Acceptance Criteria**:
- [ ] 85% 미만 매칭율은 표시되지 않는다.
- [ ] 1위는 90~96% 범위에서 rawScore 비율에 따라 결정된다.
- [ ] 2위는 87~93% 범위에서 rawScore 비율에 따라 결정된다.
- [ ] 3위는 85~91% 범위에서 rawScore 비율에 따라 결정된다.
- [ ] **퍼센트는 순위 고정 생성으로 만들고, rawScore는 범위 내 위치만 결정한다.**
- [ ] **최종 산출 후 p1 >= p2 + 1, p2 >= p3 + 1 조건을 보장한다.**
- [ ] 조건이 깨지면 p2/p3를 클램프한다.
- [ ] **퍼센트는 정수, 최소 1포인트 간격을 유지한다.**
- [ ] rawScore가 동일한 경우에도 순위가 유지된다.

---

### US-MEN-009: 추천 사유 생성 (안전성 강화)
**목표**: 사용자 특징과 멘토 스타일을 연결하여 추천 사유(2~3문장)를 생성한다.

**범위**:
- 추천 사유 생성 로직
- 사용자 특징 1~2개 + 멘토 스타일 태그 연결
- **단정 금지, 관찰 기반 표현만**

**Priority**: **P0**

**기술적 세부사항**:
- 함수 시그니처:
  ```typescript
  export async function generateRecommendationReasons(
    userFeatures: UserFeatures,
    mentor: Mentor
  ): Promise<string[]>
  ```
- LLM 프롬프트 구조:
  ```
  사용자 특징과 멘토 스타일을 연결하여 추천 사유를 2~3문장으로 작성하세요.
  
  규칙:
  - 관찰 기반 표현만 사용 ("~해 보여요 / ~일 수 있어요")
  - 단정/진단 톤 금지 ("~입니다", "~해야 합니다" 등 사용 금지)
  - 사용자 원문 직접 인용 금지
  - 사용자 특징 1~2개 + 멘토 스타일 태그 연결
  
  사용자 특징: ${JSON.stringify(userFeatures)}
  멘토: ${mentor.display_name} (${mentor.style_tags.join(", ")})
  
  응답 형식: JSON 배열 ["문장1", "문장2", "문장3"]
  ```
- 템플릿 기반 Fallback:
  ```typescript
  const templates = [
    "현재 {emotional_state} 상태로 보이시는데, {mentor.display_name}님의 {style_tag} 스타일이 도움이 될 수 있어요.",
    "{need_type}이 필요해 보이시는데, {mentor.display_name}님은 {style_tag}로 잘 맞춰드릴 수 있을 것 같아요.",
    "{topics}에 대해 이야기하셨는데, {mentor.display_name}님의 {style_tag} 접근이 도움이 될 수 있어요."
  ];
  ```
- 금지 표현 검증: 생성된 사유에 "입니다", "해야 합니다", "~다" 등 단정 표현이 포함되면 재생성 또는 템플릿 사용

**Acceptance Criteria**:
- [ ] 각 Top3 멘토마다 추천 사유가 생성된다.
- [ ] 사유는 2~3문장으로 구성된다 (줄바꿈은 UI에서).
- [ ] **사용자 원문을 직접 인용하지 않고 요약한다.**
- [ ] **"~해 보여요 / ~일 수 있어요" 형식의 관찰 기반 표현만 사용한다.**
- [ ] **"진단/단정" 톤을 사용하지 않는다.**
- [ ] 사용자 특징과 멘토 스타일이 자연스럽게 연결된다.
- [ ] **reasons 템플릿 문장에 "단정 금지" 표현 규칙이 적용되었다.**
- [ ] LLM 실패 시 템플릿 기반 fallback이 동작한다.

---

### US-MEN-010: 멘토 매칭 API 엔드포인트 (완전 구현)
**목표**: POST /api/mentors/match 엔드포인트를 완전히 구현한다.

**범위**:
- API 라우트 핸들러 (stub 교체)
- 입력 검증
- 특징 추출 → 스코어링 → 매칭율 계산 → 추천 사유 생성 파이프라인
- **mentor_matching_logs 저장 (P0 필수)**

**Priority**: **P0**

**기술적 세부사항**:
- 파이프라인 순서:
  1. 입력 검증: `conversationId`, `messages` 필수, `userId` 선택
  2. 사용자 메시지 필터링: `extractUserMessages(messages)`
  3. 메시지 부족 체크: 1개 이하 시 기본 추천 반환
  4. 특징 추출: `extractUserFeatures(userMessages)`
  5. 멘토 조회: `db.select().from(mentors).where(eq(mentors.isActive, true))`
  6. 스코어링: `calculateMentorScores(userFeatures, mentors)`
  7. 매칭율 계산: `calculateMatchPercentages(scored)`
  8. 추천 사유 생성: `Promise.all(top3.map(...generateRecommendationReasons))`
  9. 로그 저장 (비동기, 실패해도 계속):
     ```typescript
     try {
       await db.insert(mentorMatchingLogs).values({
         userId,
         conversationId,
         userMessageCount: userMessages.length,
         userFeatures,
         top3: top3.map(t => ({ mentorId: t.mentor.id, ... }))
       });
     } catch (err) {
       console.error("Failed to save matching log:", err);
       // 계속 진행
     }
     ```
  10. 응답 반환

**Acceptance Criteria**:
- [ ] conversationId, userId(optional), messages를 입력받는다.
- [ ] `extractUserMessages()`로 사용자 메시지만 필터링한다.
- [ ] Top3 멘토 정보, 매칭율, 추천 사유를 반환한다.
- [ ] 에러 처리가 적절히 구현되었다.
- [ ] **mentor_matching_logs에 결과가 저장된다 (P0 필수, 실패해도 본 기능은 동작).**
- [ ] 최소 필드: conversation_id, user_message_count, user_features, top3, created_at
- [ ] 메시지 부족 시 기본 추천이 반환된다.
- [ ] mentors 테이블이 비어있을 때 안전하게 처리된다.

---

### US-MEN-011: 멘토 추천 모달 UI
**목표**: [멘토와 대화] 버튼 클릭 시 Top3 멘토 추천 결과를 모달로 표시한다.

**범위**:
- 모달 컴포넌트
- Top3 카드 UI
- 매칭율 및 추천 사유 표시
- **투명성 라벨 추가**

**Priority**: **P0**

**기술적 세부사항**:
- 컴포넌트 구조:
  - `components/mentor/mentor-recommendation-modal.tsx`: 메인 모달
  - `components/mentor/mentor-card.tsx`: 개별 멘토 카드
- 모달 상태:
  - `isOpen`: 모달 열림/닫힘
  - `isLoading`: API 호출 중
  - `top3`: 추천 결과
  - `error`: 에러 상태
- UI 레이아웃:
  ```
  [모달 오버레이]
    [모달 컨테이너]
      [헤더: "멘토와 대화" + 닫기 버튼]
      [투명성 라벨: "이 추천은 현재 대화(사용자 이야기)를 바탕으로"]
      [로딩 상태 또는 Top3 카드]
        [멘토 카드 1]
          - displayName + mbtiType + groupName
          - matchPercent (크게)
          - styleTags (3~4개, Badge 형태)
          - reasons (2~3문장)
        [멘토 카드 2]
        [멘토 카드 3]
      [닫기 버튼]
  ```
- API 호출:
  ```typescript
  const response = await fetch('/api/mentors/match', {
    method: 'POST',
    body: JSON.stringify({
      conversationId: currentSessionId,
      userId: user?.id,
      messages: messages
    })
  });
  ```

**Acceptance Criteria**:
- [ ] 모달이 열리고 닫힌다.
- [ ] Top3 멘토 카드가 표시된다.
- [ ] 각 카드에 displayName, mbtiType, groupName이 표시된다.
- [ ] styleTags 일부(3~4개)가 표시된다.
- [ ] matchPercent가 크게 표시된다.
- [ ] reasons가 2~3문장으로 표시된다.
- [ ] 로딩 상태가 표시된다.
- [ ] **"이 추천은 현재 대화(사용자 이야기)를 바탕으로" 라벨이 표시된다.**
- [ ] 에러 상태가 표시된다.
- [ ] 모바일 반응형이 적용된다.

---

### US-MEN-012: 에러 처리 및 엣지 케이스
**목표**: 다양한 에러 상황과 엣지 케이스를 안전하게 처리한다.

**범위**:
- 사용자 메시지 부족 시 기본 추천
- mentors 테이블 비어있을 때 안전 메시지
- API 에러 처리
- **LLM 실패 시 fallback**

**Priority**: **P0**

**기술적 세부사항**:
- 사용자 메시지 부족 시:
  ```typescript
  if (userMessages.length <= 1) {
    // 기본 추천: 랜덤하게 3명 선택 (is_active=true만)
    const defaultMentors = await db.select()
      .from(mentors)
      .where(eq(mentors.isActive, true))
      .limit(3);
    
    // 매칭율 규칙 적용: 92%, 89%, 86%
    return {
      top3: defaultMentors.map((m, i) => ({
        ...m,
        matchPercent: [92, 89, 86][i],
        reasons: ["기본 추천 멘토입니다."]
      }))
    };
  }
  ```
- mentors 테이블 비어있을 때:
  ```typescript
  const mentors = await db.select().from(mentors).where(eq(mentors.isActive, true));
  if (mentors.length === 0) {
    return Response.json(
      { error: "현재 사용 가능한 멘토가 없습니다." },
      { status: 503 }
    );
  }
  ```
- LLM 실패 시:
  - `extractUserFeatures()` 내부에서 try-catch로 규칙 기반 fallback 호출
  - `generateRecommendationReasons()` 내부에서 try-catch로 템플릿 기반 fallback 호출
- API 에러 처리:
  - 네트워크 에러: "연결에 실패했습니다. 다시 시도해주세요."
  - 서버 에러 (500): "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해주세요."
  - 클라이언트 에러 (400): "입력 정보를 확인해주세요."

**Acceptance Criteria**:
- [ ] 사용자 메시지가 1개 이하일 때 기본 추천 세트를 반환한다.
- [ ] **기본 추천 시에도 매칭율 규칙(85% 이상, +1 간격)이 적용된다.**
- [ ] mentors 테이블이 비어있을 때 안전한 메시지를 표시한다.
- [ ] API 에러 시 사용자에게 적절한 메시지를 보여준다.
- [ ] **LLM 기반 특징 추출 실패 시 규칙 기반 fallback이 동작한다.**
- [ ] **LLM 기반 추천 사유 생성 실패 시 템플릿 기반 fallback이 동작한다.**
- [ ] 모든 에러가 로깅된다.

---

### US-MEN-013: 멘토 선택 및 연결 플로우
**목표**: 사용자가 추천된 멘토 중 하나를 선택하여 연결 요청을 보낼 수 있다.

**범위**:
- 멘토 선택 버튼
- 연결 요청 폼 (선택)
- 연결 상태 표시

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 사용자가 Top3 중 하나를 선택할 수 있다.
- [ ] 선택 시 연결 요청이 전송된다.
- [ ] 연결 상태가 표시된다.
- [ ] 취소가 가능하다.

---

### US-MEN-014: 멘토 연결 후 안내
**목표**: 멘토 연결 이후 AI 대화 지속 가능함을 안내한다.

**범위**:
- 안내 문구 카드
- AI 대화 지속 가능 메시지

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] AI 대화가 계속 가능함을 명확히 보여준다.
- [ ] 멘토 연결을 강요하지 않는다.

---

### US-MEN-015: 테스트 (P0 품질보험)
**목표**: 핵심 로직의 정확성을 검증한다.

**범위**:
- 매칭율 규칙 테스트
- 역전 방지 테스트
- Seed upsert 테스트

**Priority**: **P0**

**기술적 세부사항**:
- 테스트 파일: `__tests__/mentor-matching.test.ts` (선택, 또는 수동 테스트)
- 테스트 케이스:
  1. **매칭율 규칙 테스트**:
     ```typescript
     test("매칭율은 85% 이상, +1 간격", () => {
       const result = calculateMatchPercentages([
         { mentor: m1, rawScore: 20 },
         { mentor: m2, rawScore: 15 },
         { mentor: m3, rawScore: 10 }
       ]);
       expect(result[0].matchPercent).toBeGreaterThanOrEqual(85);
       expect(result[0].matchPercent).toBeGreaterThanOrEqual(result[1].matchPercent + 1);
       expect(result[1].matchPercent).toBeGreaterThanOrEqual(result[2].matchPercent + 1);
     });
     ```
  2. **역전 방지 테스트**:
     ```typescript
     test("rawScore가 거의 동점이어도 순위 역전 없음", () => {
       const result = calculateMatchPercentages([
         { mentor: m1, rawScore: 10 },
         { mentor: m2, rawScore: 9 },
         { mentor: m3, rawScore: 8 }
       ]);
       expect(result[0].matchPercent).toBeGreaterThan(result[1].matchPercent);
       expect(result[1].matchPercent).toBeGreaterThan(result[2].matchPercent);
     });
     ```
  3. **Seed upsert 테스트**:
     - Seed 스크립트를 2번 실행
     - 중복 데이터가 생성되지 않음 확인
     - 데이터가 업데이트되었는지 확인

**Acceptance Criteria**:
- [ ] 매칭율 규칙 테스트가 통과한다 (85% 이상, +1 간격).
- [ ] 역전 방지 테스트가 통과한다 (p1 >= p2 + 1, p2 >= p3 + 1).
- [ ] Seed upsert 테스트가 통과한다 (재실행 안전).
- [ ] rawScore가 동일한 경우에도 순위가 유지된다.

---

### US-MEN-016: 멘토 대화 스레드 스키마
**목표**: 멘토 전용 대화 스레드 테이블을 추가한다.

**범위**:
- `mentor_conversations` 테이블 생성
- `(user_id, mentor_id)` UNIQUE 제약
- status 관리 및 last_message_at 갱신

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] mentor_conversations 테이블이 생성되었다.
- [ ] (user_id, mentor_id) UNIQUE 제약이 적용되었다.
- [ ] status 필드가 "idle" 기본값을 가진다.
- [ ] 메시지 저장 시 last_message_at이 갱신된다.

---

### US-MEN-017: 멘토 메시지 스키마
**목표**: 멘토 대화 메시지 테이블을 추가한다.

**범위**:
- `mentor_messages` 테이블 생성
- `client_message_id` 중복 방지

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] mentor_messages 테이블이 생성되었다.
- [ ] client_message_id UNIQUE 제약이 적용되었다.
- [ ] role은 "user" | "mentor"만 허용된다.

---

### US-MEN-018: 멘토 전용 대화 API
**목표**: 멘토 대화 생성/조회/메시지 전송 API를 구현한다.

**범위**:
- POST `/api/mentors/:mentorId/conversation` (get-or-create, idempotent)
- GET `/api/conversations/:conversationId` (권한 검증)
- POST `/api/conversations/:conversationId/messages` (중복 방지, status=waiting)
- GET `/api/conversations/:conversationId/messages?after=cursor` (증분 조회)

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] user_id 권한 검증이 동작한다.
- [ ] conversation get-or-create가 중복 생성되지 않는다.
- [ ] client_message_id로 중복 메시지가 저장되지 않는다.
- [ ] status가 waiting → replied/error로 전이된다.

---

### US-MEN-018A: 멘토 권한 구분 및 모니터링
**목표**: 로그인한 사용자가 멘토인지 구분하고, 권한에 따라 접근 범위를 제한한다.

**범위**:
- `mentor_accounts` 테이블 추가 (user_id, mentor_id, role)
- role: `master` | `mentor`
- 마스터 멘토는 전체 멘토 대화를 조회 가능
- 일반 멘토는 본인에게 연결된 `mentor_id`의 대화만 조회 가능
- 일반 사용자(user)는 본인 대화만 접근 가능
- 마스터 멘토 초기 지정: `uphimup`, `slvna7`

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] mentor_accounts 테이블이 생성되었다.
- [ ] 마스터 멘토는 전체 멘토 대화 목록/메시지를 조회할 수 있다.
- [ ] 일반 멘토는 본인에게 연결된 mentor_id의 대화만 조회할 수 있다.
- [ ] 일반 사용자는 본인 대화만 조회 가능하다.
- [ ] uphimup, slvna7 계정이 master로 등록된다.

---

### US-MEN-018B: 마스터 멘토 인박스 UI
**목표**: 마스터 멘토가 전체 대화 요청을 한 화면에서 모니터링할 수 있게 한다.

**범위**:
- `/mentor` 화면에서 권한에 따라 목록 렌더링을 분기한다.
- 마스터 멘토: 전체 대화 스레드를 카드 리스트로 표시
- 일반 멘토: 본인 대화만 표시 (기존 동작 유지)
- 카드 필드: 요청자 표시(닉네임/이메일 앞부분), 대화 수, 연결 멘토 정보, 상태, 마지막 메시지 요약(20자), 마지막 대화 시간
- 카드 클릭 시 `/mentor/conversations/{conversationId}` 상세 화면으로 이동
- 필터: 멘토별/상태별 간단 필터 (optional)
- 신규/미답변/긴급 상태에 따라 우측 상단 점 색상 표시
  - 긴급(우울/자해/충동 등): 최우선 + 위험 색상
  - 안읽음 1시간 이상: 위험(높음)
  - 안읽음 1시간 이내: 주의(중간)
  - 읽음 후 미답변 10분 이상: 주의(중간)
  - 읽음 후 미답변 10분 이내: 낮음
  - 답변 완료: 정상

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 마스터 멘토 계정으로 접속 시 전체 대화 스레드가 표시된다.
- [ ] 카드에 요청자 정보/대화 수/연결 멘토/상태/요약/시간이 노출된다.
- [ ] 카드 클릭 시 해당 conversation 상세 화면이 열린다.
- [ ] 상태(안읽음/미답변/답변)에 따라 점 색상이 구분된다.
- [ ] 일반 멘토는 본인 대화만 볼 수 있다.

---

### US-MEN-019: 멘토 비동기 응답 처리
**목표**: 멘토 응답을 비동기로 처리하는 구조를 분리한다.

**범위**:
- mock worker 분리 (TODO: 실제 큐로 교체)
- status 전이 반영
- 실패 시 error 처리

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 사용자 메시지 저장 시 status=waiting으로 변경된다.
- [ ] 멘토 응답 생성 후 status=replied로 변경된다.
- [ ] 실패 시 status=error로 변경된다.
- [ ] TODO 주석으로 확장 포인트가 명시된다.

---

### US-MEN-020: 멘토 전용 채팅 UI
**목표**: 멘토 전용 채팅 화면을 제공한다.

**범위**:
- `/mentor/[mentorId]/page.tsx` 라우트 추가
- 상단 프로필 + 상태 배지
- 메시지 리스트 + 입력창
- 멘토 카드 클릭 시 즉시 라우팅

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 멘토 카드 클릭 시 `/mentor/{mentorId}`로 이동한다.
- [ ] 화면 상단에 멘토 프로필과 상태 배지가 표시된다.
- [ ] 메시지 전송 후 optimistic UI가 동작한다.
- [ ] system 메시지는 생성하지 않는다.

---

### US-MEN-021: 오프라인 연결 메시지 초안
**목표**: 멘토 연결 타이밍에 사람 연결 선택과 메시지 초안을 제공한다.

**범위**:
- 상담교사/부모/멘토/담임 선택 UI
- 메시지 초안 카드 + 복사 버튼
- 보호 구간 상태에서만 노출

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 보호 구간 또는 반복 감지 시 노출된다.
- [ ] 선택한 대상에 맞는 초안이 표시된다.
- [ ] 복사 기능이 동작한다.

---

### US-MEN-022: 멘토 대화함 (인박스)
**목표**: 멘토별 스레드를 모아 확인할 수 있는 대화함을 제공한다.

**범위**:
- `/mentor` 라우트
- 멘토 카드(상태 배지, 최근 메시지)
- 카드 클릭 시 `/mentor/{mentorId}` 이동

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 멘토별 스레드 카드가 표시된다.
- [ ] 상태 배지가 표시된다.
- [ ] 최근 메시지 요약이 표시된다.
- [ ] 카드 클릭 시 해당 멘토 채팅으로 이동한다.

---

### US-MEN-023: 멘토 비동기 큐 처리
**목표**: 멘토 응답을 실제 큐 구조로 처리한다.

**범위**:
- DB 기반 작업 큐(mentor_message_jobs)
- 큐 처리 API (크론/스케줄러용)
- 처리 결과에 따라 status 전이

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] mentor_message_jobs 테이블이 생성된다.
- [ ] 메시지 전송 시 큐에 작업이 적재된다.
- [ ] 처리 API가 pending 작업을 처리한다.
- [ ] 처리 성공 시 status=replied, 실패 시 status=error로 전이된다.
- [ ] 크론 스케줄러가 `/api/mentors/jobs/process`를 주기 호출한다.

---

### US-MEN-024: 멘토 응답 생성(LLM)
**목표**: 멘토 프로필에 맞춘 LLM 응답을 생성한다.

**범위**:
- 멘토 프로필 기반 시스템 프롬프트 구성
- 룰체커 + 리라이트 적용
- 최근 메시지 기반 응답 생성

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 멘토 프로필(스타일 태그)이 응답에 반영된다.
- [ ] 응답은 공감→정리→선택지 구조를 따른다.
- [ ] 룰체커 위반 시 리라이트가 적용된다.

---

## 3. 산출물 (스펙 요약)

### 3.1 DB 스키마

**mentors 테이블**
- id: uuid (PK)
- code: text (unique, 예: MBTI_INFP) - **upsert 기준**
- display_name: text (예: 상처 치유자)
- mbti_type: text (예: INFP)
- group_name: text (Diplomats/Analysts/Sentinels/Explorers)
- keywords: text[]
- intro: text
- recommended_for: text
- style_tags: text[] (매칭 핵심, **표준 목록에서만 선택**)
- tone_profile: text (default: 'neutral')
- contra_tags: text[]
- opening_message: text (nullable)
- is_active: boolean (default: true) - **필터링 필수**
- sort_order: int (default: 0)
- created_at: timestamptz
- updated_at: timestamptz

**mentor_matching_logs 테이블** (**P0 필수**)
- id: uuid (PK)
- user_id: uuid (nullable)
- conversation_id: text
- user_message_count: int
- user_features: jsonb
- candidates: jsonb (선택)
- top3: jsonb
- created_at: timestamptz

**mentor_conversations 테이블**
- id: uuid (PK)
- user_id: uuid (FK -> users.id)
- mentor_id: uuid (FK -> mentors.id)
- status: text ('idle' | 'waiting' | 'replied' | 'error' | 'closed')
- last_message_at: timestamptz
- created_at: timestamptz
- updated_at: timestamptz
- UNIQUE (user_id, mentor_id)

**mentor_messages 테이블**
- id: uuid (PK)
- conversation_id: uuid (FK -> mentor_conversations.id)
- role: text ('user' | 'mentor')
- content: text
- client_message_id: uuid (중복 방지)
- created_at: timestamptz
- UNIQUE (client_message_id)

### 3.2 API 스펙

**POST /api/mentors/match**
- Input: { conversationId, userId?, messages }
- Output: { top3: [{ mentorId, mbtiType, displayName, groupName, styleTags, matchPercent, reasons }], userFeatures }

**핵심 규칙**:
- `extractUserMessages(messages)`로 `role === 'user'`만 필터링
- 서버에서 필터링 확정 (클라이언트 신뢰 문제 방지)

**POST /api/mentors/:mentorId/conversation**
- Input: { } (auth 기반)
- Output: { conversation, mentor }
- user_id + mentor_id 기준 get-or-create (idempotent)

**GET /api/conversations/:conversationId**
- Output: { conversation, mentor, messages }
- user_id 권한 검증 필수

**POST /api/conversations/:conversationId/messages**
- Input: { content, clientMessageId }
- Output: { message }
- client_message_id 중복 방지
- status=waiting 전이 + 비동기 응답 트리거

**GET /api/conversations/:conversationId/messages?after=cursor**
- Output: { messages }
- cursor 기반 증분 조회 (created_at + id 조합)

### 3.3 매칭율 규칙 (강화)
- 85% 미만 표시 금지
- 1위: 90~96% (rawScore 비율 반영)
- 2위: 87~93% (rawScore 비율 반영)
- 3위: 85~91% (rawScore 비율 반영)
- **퍼센트는 순위 고정 생성, rawScore는 범위 내 위치만 결정**
- **최소 1포인트 간격 보장: p1 >= p2 + 1, p2 >= p3 + 1**
- 조건 깨지면 p2/p3 클램프
- **퍼센트는 정수**

### 3.4 사용자 특징 스키마
```json
{
  "emotional_state": ["지침", "불안", "우울", "평온", "혼란", "분노", "외로움"],
  "need_type": ["공감", "해결", "루틴회복", "동기부여", "관계회복", "환기", "정리/분석"],
  "conversation_preference": {
    "directness_ok": boolean,
    "energy_level_preference": ["차분", "보통", "활기"]
  },
  "topics": ["학교부적응", "친구관계", "성적", "진로", "자존감", "가정", "수면/생활리듬"],
  "evidence": ["요약된 근거 문장 1", "요약된 근거 문장 2"]
}
```

### 3.5 추천 사유 규칙
- **관찰 기반 표현만**: "~해 보여요 / ~일 수 있어요"
- **단정 금지**: "진단/단정" 톤 사용 금지
- 사용자 발화 직접 인용 금지
- 2~3문장 (줄바꿈은 UI에서 처리)

### 1.5 대화 진행 가이드(프롬프트/룰체커/플로우)
- 프롬프트 레이어 분리: System/Developer/User/Tool/RAG/Assistant
- 룰체커 기반 위반 감지 + 리라이트 보정
- 오프라인 연계까지 포함한 1장 플로우 문서
- 상세: `docs/guides/mentor-conversation-flow.md`

### 3.6 표준 태그 시스템
- `lib/ai/mentor-tags.ts`에 정의
- STYLE_TAGS: 표준 스타일 태그 목록
- NEED_TYPES: 표준 필요 유형 목록
- 매핑 테이블: need_type → tag weight

---

## 4. 구현 우선순위 (수정)

### Phase 1: 핵심 기능 (P0) - 순서 조정

1. **DB 스키마 및 마이그레이션** (US-MEN-001)
2. **표준 태그 상수 정의** (US-MEN-002)
3. **Seed 데이터 삽입 (Idempotent)** (US-MEN-003)
4. **사용자 메시지 필터링 유틸** (US-MEN-004)
5. **멘토 매칭 API Stub** (US-MEN-005) - **UI 연결 테스트용**
6. **사용자 특징 추출 로직** (US-MEN-006)
7. **멘토 매칭 스코어링 로직** (US-MEN-007)
8. **매칭율 계산 및 정규화 (역전 방지 강화)** (US-MEN-008)
9. **추천 사유 생성 (안전성 강화)** (US-MEN-009)
10. **멘토 매칭 API 엔드포인트 (완전 구현)** (US-MEN-010) - **Stub 교체**
11. **멘토 추천 모달 UI** (US-MEN-011)
12. **에러 처리 및 엣지 케이스** (US-MEN-012)
13. **테스트 (P0 품질보험)** (US-MEN-015)

### Phase 2: 멘토 전용 채팅 (P0)

14. 멘토 대화 스레드 스키마 (US-MEN-016)
15. 멘토 메시지 스키마 (US-MEN-017)
16. 멘토 전용 대화 API (US-MEN-018)
17. 멘토 비동기 응답 처리 (US-MEN-019)
18. 멘토 전용 채팅 UI (US-MEN-020)

### Phase 3: 연결 플로우 (P1)

19. 멘토 선택 및 연결 플로우 (US-MEN-013)
20. 멘토 연결 후 안내 (US-MEN-014)
21. 멘토 비동기 큐 처리 (US-MEN-023)

---

## 5. P0 필수 체크리스트

### 데이터 및 스키마
- [ ] mentors 테이블에 code unique 제약
- [ ] mentor_matching_logs 테이블 생성 (P0 필수)
- [ ] Seed는 upsert로, 재실행 안전하게
- [ ] mentor_conversations UNIQUE (user_id, mentor_id) 적용
- [ ] mentor_messages client_message_id UNIQUE 적용

### 필터링 및 안전성
- [ ] match API에서 user messages만 추출하는 유틸 함수 1개로 고정
- [ ] 서버에서 `role === 'user'`만 필터링 확정
- [ ] is_active=true만 후보로 사용

### 매칭율 규칙
- [ ] percent는 정수, 최소 1포인트 간격 유지
- [ ] p1 >= p2 + 1, p2 >= p3 + 1 조건 보장
- [ ] 조건 깨지면 p2/p3 클램프

### 추천 사유
- [ ] reasons 템플릿 문장에 "단정 금지" 표현 규칙 적용
- [ ] 관찰 기반 표현만 사용 ("~해 보여요 / ~일 수 있어요")
- [ ] 사용자 발화 직접 인용 금지

### 표준화
- [ ] 태그 표준 상수 파일 생성 (`lib/ai/mentor-tags.ts`)
- [ ] Seed에서만 사용하도록 강제

### 로깅
- [ ] 로그 저장은 P0에 포함 (실패해도 본 기능은 동작)
- [ ] 최소 필드: conversation_id, user_message_count, user_features, top3, created_at

### UI
- [ ] 모달에 "이 추천은 현재 대화(사용자 이야기)를 바탕으로" 라벨
- [ ] 멘토 채팅 상단에 상태 배지 표시
- [ ] system 메시지는 생성하지 않음

### 테스트
- [ ] 매칭율 규칙 테스트
- [ ] 역전 방지 테스트
- [ ] Seed upsert 테스트
