# Epic 10: 온보딩 & 체크인 수집 플로우

**목표**: 입력 허들을 최소화하면서도 의미 있는 대화(위로/회복/새힘/하나님을 알아감)를 돕는 사용자 정보 수집/활용 온보딩을 설계한다.

**예상 스토리 수**: 10-12개

---

## 1. 공통 구현 가이드 (Technical Direction)

### 1.1 핵심 원칙
- 최초 온보딩은 **30초 이내**, 필수는 **별칭 1개**만.
- **스킵 가능**: 변하는 정보(State)는 로그인 시 매번 물어보되 항상 "건너뛰기" 제공.
- **Identity 1회 수집**: 변하지 않는 정보는 최초 1회만 묻고, 이후 재질문 금지.
- **State 재확인**: 이전 응답과 연결하는 문장으로 가볍게 묻는다.
- **종교 강요 금지**: 사용자가 열려 있을 때만 선택하게 한다.

### 1.2 데이터 분류
- **Identity Layer (변하지 않는 정보)**: nickname(필수), age_band, locale_country, interests_static
- **State Layer (변하는 정보)**: mood_state, conversation_intent_today, faith_openness_today

### 1.3 UI 원칙
- 질문은 1~2스텝, 선택형(라디오/칩) 위주.
- 상단 진행률은 최소화.
- CTA는 "시작하기" 우선, 스킵은 보조.

---

## 2. 스토리 목록

### US-ONB-001: 최초 온보딩 (별칭 필수)
**목표**: 별칭 1개만 필수로 받아 빠르게 대화 시작.

**범위**:
- 별칭 입력 (필수)
- 자동 생성기
- 최소 1 스텝 UI

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 별칭이 없으면 온보딩 완료 불가.
- [ ] "자동으로 만들기/다시 만들기" 동작 제공.
- [ ] "언제든 바꿀 수 있어요." 보조문구 표시.

---

### US-ONB-002: 선택 정보 입력 (연령대/관심사)
**목표**: 선택 정보는 한 화면에서 빠르게 입력.

**범위**:
- age_band (라디오)
- interests_static (칩, 최대 3개)
- 스킵 CTA

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 연령대 옵션: 10대/20대/30대/40대/50대+/선택 안 함.
- [ ] 관심사 최대 3개 선택.
- [ ] 스킵 가능.

---

### US-ONB-003: 재로그인 체크인 (mood_state)
**목표**: 로그인마다 현재 마음 상태만 빠르게 확인하되, 24시간 이내에는 재질문하지 않는다.

**범위**:
- mood_state 단일 선택
- 이전 답변 연결 문구
- 스킵 제공
- 24시간 쿨다운 (마지막 체크인 기준)

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] mood_state 5~6개 옵션 제공.
- [ ] 이전 값 있으면 연결 문구 사용.
- [ ] "지금은 건너뛰기" 제공.
- [ ] 마지막 체크인 후 24시간 이내라면 질문을 생략하고 즉시 대화로 진입한다.

---

### US-ONB-004: 오늘 대화 의도 (조건부)
**목표**: 필요 시 오늘의 대화 의도만 추가로 묻는다.

**범위**:
- conversation_intent_today 단일 선택
- 조건부 노출
- 스킵 가능

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] mood_state가 "지침/걱정/무거움/잘 모르겠어요"일 때 노출.
- [ ] 또는 첫 재방문 시 1회 노출.
- [ ] 옵션 5개 이내.

---

### US-ONB-005: 영적 대화 개방도 (조건부)
**목표**: 사용자 의사가 있을 때만 영적 대화 옵션을 확인.

**범위**:
- faith_openness_today 단일 선택
- 조건부 노출
- 스킵 가능

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] interests_static에 "신앙과 하나님" 선택 시 노출.
- [ ] 또는 최근 N회에서 영적 대화 요청 시 노출.
- [ ] 또는 intent가 "기도/묵상"일 때만 노출.

---

### US-ONB-006: 별칭 자동 생성기
**목표**: 자연스러운 한국어 별칭 생성.

**범위**:
- prefix/suffix 조합
- 중복 방지 숫자/이모지 옵션

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 생성 예시: "고요한걸음", "따뜻한빛", "다시걷는마음".
- [ ] 과도한 종교 표현 금지.
- [ ] 버튼 클릭 즉시 생성.

---

### US-ONB-007: 데이터 모델 설계
**목표**: Identity/State 정보를 분리 저장.

**범위**:
- UserProfile
- UserState 스냅샷

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] Identity는 1회 수집 후 재질문 금지.
- [ ] State는 로그인 시 스냅샷 저장.

---

### US-ONB-008: 대화 진입 프롬프트 반영
**목표**: 수집 정보가 대화 시작 톤에 반영된다.

**범위**:
- system/context에 nickname/age/locale/interests 포함
- 최근 State를 "오늘의 상태"로 전달

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] mood_state에 따른 첫 응답 분기 적용.
- [ ] faith_openness_today에 따라 영적 제안 강도 조절.

---

### US-ONB-009: 에러/엣지케이스 처리
**목표**: 입력 누락/스킵/익명 전환을 안정적으로 처리.

**범위**:
- nickname 미입력
- 스킵
- 익명 사용자 전환
- 중복 별칭

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] nickname 미입력 시 다음 진행 불가.
- [ ] 스킵 시 기본값/빈값 저장.
- [ ] 익명 → 로그인 전환 시 Identity 유지.

---

### US-ONB-010: 오늘은 묻지 않기 (24시간 정책)
**목표**: 잦은 체크인으로 인한 피로도를 줄이기 위해 하루 한 번만 상태를 묻는다.

**범위**:
- 체크인 타임스탬프 기록
- 재진입 시점 비교 로직
- "오늘 하루 묻지 않기" 옵션 (명시적 스킵 시)

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 사용자가 체크인을 완료하면 `last_checkin_at` 갱신.
- [ ] 재진입 시 `current_time - last_checkin_at < 24h` 이면 체크인 생략.
- [ ] 명시적으로 "건너뛰기"를 선택한 경우에도 24시간 동안 묻지 않음 (옵션).

---

### US-ONB-011: 민감 정보 수집 안내
**목표**: 심리 상태 및 영적 개방도 수집에 대해 사용자에게 안심을 주는 안내를 제공한다.

**범위**:
- 안내 문구 (하단/툴팁)
- 데이터 활용 범위 명시 (대화 맥락용으로만 사용)

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] "모든 상태 정보는 대화를 돕는 용도로만 사용되며, 언제든 변경/삭제 가능합니다." 문구 표시.
- [ ] 영적 대화 옵션 노출 시 "종교적인 대화가 부담스럽다면 건너뛰셔도 좋습니다." 안내 포함.

---

## 3. 산출물 (스펙 요약)

### 3.1 온보딩 화면 스펙
- 필수: nickname
- 선택: age_band, interests_static
- 컴포넌트: input + radio + chip
- 문구:
  - 헤더: "조금 더 당신에게 맞는 대화를 위해, 짧게만 여쭤볼게요."
  - 라벨: "어떻게 불러드릴까요?"
  - placeholder: "예: 고요한걸음"
  - 보조: "언제든 바꿀 수 있어요."
  - CTA: "시작하기" / "건너뛰고 시작하기"

### 3.2 재로그인 체크인 화면 스펙
- 기본 1문항: mood_state
- 조건부: conversation_intent_today, faith_openness_today
- 스킵: "지금은 건너뛰기"

### 3.3 DB 스키마 (제안)
**UserProfile**
- user_id (PK/FK)
- nickname (required)
- age_band (nullable)
- locale_country (nullable)
- interests_static (array nullable)
- created_at, updated_at

**UserState**
- user_id (FK)
- mood_state (nullable)
- conversation_intent_today (nullable)
- faith_openness_today (nullable)
- recorded_at (timestamp)
- expires_at (timestamp) -- 24시간 정책용
- source (login_checkin | in_conversation)

### 3.4 상태별 첫 메시지 템플릿 (예시)
- mood_state=조금 지쳐요: "오늘 많이 지치셨군요. 가장 무거운 건 무엇이었나요?"
- mood_state=걱정/불안: "마음이 불안할 수 있어요. 지금 가장 신경 쓰이는 건 뭐예요?"
- mood_state=무거움: "마음이 무거운 날이 있죠. 오늘은 어떤 게 특히 크게 느껴졌나요?"
- mood_state=평온: "평온함이 느껴지네요. 요즘 붙잡고 싶은 방향이 있나요?"
- mood_state=감사: "감사한 마음이 있군요. 그 마음을 더 들려주실래요?"
- mood_state=잘 모르겠어요: "괜찮아요. 지금 떠오르는 생각부터 천천히 나눠볼까요?"

### 3.5 에러/엣지케이스
- nickname 중복: 숫자/이모지 자동 추가 또는 사용자 재입력 유도
- 미입력: CTA 비활성화 + 안내 문구
- 스킵: 기본값 저장 후 즉시 대화 진입
- 익명 → 로그인 전환: 기존 프로필 병합 정책 정의
