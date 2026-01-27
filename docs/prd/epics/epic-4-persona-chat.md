# Epic 4: AI 페르소나 시스템 및 채팅 엔진

**목표**: 페르소나별 톤 차이를 반영한 대화 경험을 제공하고 채팅 흐름의 기반을 구축한다.

**예상 스토리 수**: 10개

---

## 1. 공통 구현 가이드 (Technical Direction)

이 섹션은 모든 스토리에 공통적으로 적용되는 기술 표준입니다.

### 1.1 UX 원칙
- **비판단성**: 페르소나 선택은 언제든 변경 가능함을 전제로 한다.
- **비해결 원칙**: 대화는 비판단적이며 해결을 강요하지 않는다.
- **차분함**: 대화 흐름을 방해하지 않는 미니멀한 인터랙션
- **선택권 존중**: 페르소나 변경, 대화 종료는 언제든 가능함을 명확히 한다.

### 1.1.1 콘텐츠 관리 원칙
- **문구 중앙화**: 모든 비기능 텍스트는 `lib/text/**`에 목적별로 분리한다.
- **페르소나 텍스트 분리**: 환영/로딩/systemPrompt는 `lib/text/persona/*`에서 관리한다.

### 1.1.2 프롬프트/가드레일 원칙
- **프롬프트 레이어 분리**: System/Developer/User/Tool-RAG/Assistant 템플릿을 분리 관리
- **룰체커 + 리라이트**: 규칙 위반 시 자동 보정 로직을 적용한다
- **도구 카드 주입**: RAG는 tool_cards 포맷으로만 주입한다
- **반복 감지 강화**: 최근 3턴 키워드 기반으로 주제 반복 시 Next 전환을 유도한다
- **보호 구간 표시**: 반복 감지 또는 민감 주제 시 보호 구간 상태를 활성화한다
- 상세 가이드: `docs/guides/mentor-conversation-flow.md`

### 1.2 UI 원칙
- 페르소나의 색조/아이콘은 과하지 않게 구분
- 대화 흐름을 방해하지 않는 미니멀 UI
- 다크 테마 기반 감성 톤 유지

### 1.3 Tailwind CSS Technical Direction
- **Config & Theme**: `tailwind.config.ts`의 `theme.extend`를 적극 활용하여 디자인 토큰을 중앙화한다.
  - **Colors**: 다크 테마 기반 (`slate-800/60`, `slate-900`, `indigo-950`) 감성 톤 유지
  - **Typography**: 가독성을 위한 `line-height` (leading-relaxed) 및 부드러운 폰트 웨이트 설정
  - **Radius**: 심리적 안정감을 주는 넉넉한 라운딩 처리 (`rounded-2xl`, `rounded-3xl`)
- **Styling Strategy**:
  - `clsx` 또는 `tailwind-merge`를 사용하여 조건부 스타일링을 관리한다
  - 복잡한 컴포넌트(메시지 버블, 입력창)는 `cva`(class-variance-authority) 패턴을 고려한다
- **Animations**: JS 애니메이션 라이브러리보다는 Tailwind 유틸리티(`transition-all duration-300 ease-out`, `animate-fade-in`)를 우선 사용한다
- **Message Bubbles**: 사용자/AI 메시지 구분을 위한 색상 차이를 최소화하되, 구분 가능하게 (`bg-slate-800/60` vs `bg-indigo-900/40`)

### 1.4 Accessibility Principles (A11y)
- **Keyboard Navigation**: 모든 인터랙티브 요소(버튼, 입력창, 메시지)는 `Tab` 키로 접근 가능해야 하며, `focus-visible:ring`으로 포커스 상태를 명확히 표시한다
- **ARIA Attributes**: 
  - 메시지 영역은 `role="log"` 또는 `role="region"` 사용
  - 로딩 상태는 `aria-live="polite"` 사용
  - 기능적 버튼은 `aria-label`을 필수로 포함한다
- **Contrast**: 텍스트와 배경 간 명암비는 WCAG AA 기준(4.5:1)을 준수하되, 차분함을 해치지 않는 선에서 조정한다
- **Motion**: `prefers-reduced-motion` 미디어 쿼리를 지원하여 애니메이션 민감 사용자에게는 전환 효과를 최소화한다

### 1.5 QA/Testing Checklist
- [ ] **Responsive**: Mobile(375px), Tablet(768px), Desktop(1024px+) 브레이크포인트에서 레이아웃 깨짐 확인
- [ ] **Message Flow**: 긴 메시지가 줄바꿈되고, 스크롤이 자연스럽게 동작하는가?
- [ ] **Interactions**: Hover, Active, Focus, Disabled 상태의 스타일이 모두 정의되었는가?
- [ ] **Content Overflow**: 메시지 텍스트가 길어질 때 줄바꿈, 말줄임(...) 처리가 적절한가?
- [ ] **AI Response**: AI 응답이 표시될 때 스크롤이 자동으로 하단으로 이동하는가?

---

## 2. 스토리 목록

### US-CHAT-001: 페르소나 선택 진입 UX
**목표**: 페르소나를 선택하고 대화를 시작하는 흐름을 제공한다.

**범위**:
- 선택 UI (진입 페이지에서 `/chat/{persona}`로 이동)
- 시작 안내 문구
- 세션 생성 로직 연결

**제외 사항**:
- 페이먼트 시스템 연동 (에픽 3에서 구현)
- 크레딧 차감 로직

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 페르소나 선택이 명확한 1차 액션이다.
- [ ] 선택 후 즉시 대화가 시작되는 것으로 인지된다.
- [ ] URL 경로(`/chat/mom`)로 페르소나가 전달된다.
- [ ] 세션이 생성되고 환영 메시지가 표시된다.
- [ ] 모바일과 데스크톱에서 모두 자연스럽게 동작한다.
- [ ] 기본 4개 페르소나는 기본 화면에 노출된다.
- [ ] "더 많은 페르소나 보기 (애니어그램 기반)" 버튼으로 확장 목록을 토글할 수 있다.
- [ ] "기존 대화 이어가기" 버튼이 페르소나 선택 영역에 함께 표시된다.
- [ ] "기존 대화 이어가기" 클릭 시 가장 최근에 대화했던 페르소나의 세션으로 자동 연결된다.

**Tailwind 구현 메모**:
- 진입 페이지(`app/page.tsx`)의 페르소나 카드 클릭 시 `/chat/{id}`로 이동
- 채팅 페이지에서 `useSearchParams()`로 페르소나 파라미터 읽기
- 페르소나별 아이콘/이름 매핑은 기존 `personaMap`, `personaIconMap` 활용

**Accessibility 메모**:
- 페르소나 선택 카드는 `aria-label`로 접근성 제공
- 키보드 네비게이션으로 페르소나 선택 가능

---

### US-CHAT-002: 페르소나별 환영 메시지
**목표**: 선택된 페르소나에 맞는 첫 인사 메시지를 제공한다.

**범위**:
- 환영 메시지 템플릿 (4개 페르소나별)
- 표시 위치 (메시지 목록 최상단)
- 세션 생성 시 자동 표시

**제외 사항**:
- AI 동적 생성 (초기에는 정적 템플릿 사용)

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 각 페르소나마다 첫 메시지 톤이 구분된다.
- [ ] 판단/조언 톤이 포함되지 않는다.
- [ ] 환영 메시지는 AI 메시지 버블로 표시된다 (`role="assistant"`).
- [ ] 새 세션 생성 시에만 표시되고, 기존 세션 재개 시에는 표시되지 않는다.
- [ ] 메시지는 차분하고 따뜻한 톤으로 작성된다.
- [ ] 환영 메시지는 3~5개 중 랜덤으로 노출된다.

**Tailwind 구현 메모**:
- 환영 메시지는 `lib/text/persona/welcome.ts`에 정의
- 세션 생성 시 `messages` 배열에 첫 메시지로 추가
- 메시지 버블 컴포넌트로 렌더링 (`bg-indigo-900/40` 등 AI 메시지 스타일)

**Accessibility 메모**:
- 환영 메시지는 `role="log"` 영역 내에 포함
- 스크린 리더가 "AI 메시지"로 인식할 수 있도록 `aria-label` 또는 시맨틱 마크업

---

### US-CHAT-003: 대화 중 페르소나 표시 UI
**목표**: 현재 페르소나를 대화 상단에서 확인할 수 있도록 한다.

**범위**:
- 헤더 내 페르소나 표시
- 아이콘/이름
- 페르소나 변경 버튼 (선택적)

**제외 사항**:
- 페르소나 변경 기능 (US-CHAT-004에서 구현)

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 현재 페르소나가 항상 노출된다.
- [ ] 시각적 강조가 과하지 않다.
- [ ] 페르소나 아이콘과 이름이 함께 표시된다.
- [ ] 모바일에서도 페르소나 정보가 잘 보인다.
- [ ] 헤더가 스크롤 시에도 고정되어 있다.

**Tailwind 구현 메모**:
- 헤더는 `sticky top-0` 또는 `fixed`로 고정
- 페르소나 정보는 `flex items-center gap-2`로 아이콘과 텍스트 배치
- 아이콘은 `w-8 h-8 rounded-full` 크기
- 텍스트는 `text-sm text-slate-300`로 차분한 톤

**Accessibility 메모**:
- 페르소나 정보는 `aria-label`로 "현재 페르소나: {이름}" 제공
- 아이콘은 `alt` 또는 `aria-hidden="true"` 처리

---

### US-CHAT-004: 페르소나 변경 진입 UI
**목표**: 대화 중 페르소나 변경을 안내하는 UI를 제공한다.

**범위**:
- 변경 안내 버튼/링크
- 페르소나 선택 모달/드로어 (선택적)

**제외 사항**:
- 페이먼트 시스템 연동
- 세션 전환 시 크레딧 차감 로직

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] 변경이 가능함을 은은하게 안내한다.
- [ ] 강요/권유 표현이 없다.
- [ ] 버튼/링크는 헤더 또는 설정 영역에 배치된다.
- [ ] 클릭 시 페르소나 선택 화면으로 이동하거나 모달이 열린다.
- [ ] 변경 시 기존 세션은 유지되고 새 세션이 생성된다.

**Tailwind 구현 메모**:
- 버튼은 `variant="ghost"` 또는 `variant="outline"`으로 최소 강조
- 텍스트는 "페르소나 변경" 또는 "다른 페르소나와 대화하기" 등 중립적 표현
- 모바일에서는 드로어, 데스크톱에서는 모달 고려

**Accessibility 메모**:
- 버튼은 `aria-label="페르소나 변경"` 제공
- 키보드로 접근 가능

---

### US-CHAT-005: 메시지 전송 피드백
**목표**: 메시지 전송 시 즉각적인 피드백을 제공한다.

**범위**:
- 전송 버튼 상태 (로딩/비활성화)
- 전송 후 입력창 초기화
- 메시지 목록에 사용자 메시지 즉시 추가

**제외 사항**:
- 페이먼트 시스템 연동
- 크레딧 차감 로직

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 전송 후 입력창이 초기화된 것처럼 보인다.
- [ ] 피드백이 과도하게 튀지 않는다.
- [ ] 전송 중에는 버튼이 비활성화되거나 로딩 상태로 표시된다.
- [ ] 사용자 메시지가 즉시 메시지 목록에 추가된다.
- [ ] 전송 실패 시 에러 메시지가 표시된다.

**Tailwind 구현 메모**:
- 전송 버튼은 `disabled:opacity-50 disabled:cursor-not-allowed`로 비활성화 상태 표현
- 입력창은 `value=""`로 초기화
- 전송 중에는 버튼에 스피너 아이콘 추가 (lucide-react의 `Loader2` 등)
- 메시지 추가 시 `animate-in fade-in slide-up` 애니메이션

**Accessibility 메모**:
- 전송 버튼은 `aria-label="메시지 전송"` 제공
- 로딩 상태는 `aria-busy="true"` 사용
- 전송 실패 시 `aria-live="assertive"`로 에러 메시지 알림

---

### US-CHAT-006: AI 응답 지연 안내
**목표**: 응답 지연 시 차분한 안내를 제공한다.

**범위**:
- 로딩/타이핑 인디케이터
- 안내 메시지 ("잠시만 기다려주세요" 등)
- 스켈레톤 UI 또는 점 애니메이션

**제외 사항**:
- 실제 AI 응답 생성 로직 (별도 구현)

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] "기다려도 괜찮다"는 메시지가 포함된다.
- [ ] 애니메이션 속도는 느리고 안정적이다.
- [ ] 로딩 인디케이터는 AI 메시지 버블 위치에 표시된다.
- [ ] 응답이 도착하면 로딩 인디케이터가 사라지고 실제 메시지가 표시된다.
- [ ] `prefers-reduced-motion` 사용자는 애니메이션이 최소화된다.

**Tailwind 구현 메모**:
- 로딩 메시지는 `lib/text/persona/loading.ts`에서 관리
- 로딩 인디케이터는 `bg-indigo-900/40 rounded-2xl p-4`로 AI 메시지 버블과 유사한 스타일
- 점 애니메이션은 `animate-pulse` 또는 커스텀 `@keyframes` 사용
- 텍스트는 `text-slate-300 text-sm`로 차분한 톤
- `animate-[pulse_2s_ease-in-out_infinite]`로 느린 펄스 효과

**Accessibility 메모**:
- 로딩 상태는 `aria-live="polite"`로 스크린 리더에 알림
- `aria-busy="true"`로 영역이 로딩 중임을 표시
- 로딩 메시지는 "AI가 응답을 준비하고 있습니다" 등 명확한 설명

---

### US-CHAT-007: 메시지 타임스탬프 표시
**목표**: 메시지에 시간 정보를 제공한다.

**범위**:
- 타임스탬프 포맷 (HH:mm 또는 상대 시간)
- 메시지 버블 내 표시 위치
- 시간 그룹핑 (같은 시간대 메시지는 하나만 표시)

**제외 사항**:
- 복잡한 시간대 처리 (초기에는 로컬 시간만)

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] 시간 정보는 보조 정보로 작게 표시된다.
- [ ] 시선 분산을 최소화한다.
- [ ] 타임스탬프는 메시지 버블 하단 또는 우측에 작게 표시된다.
- [ ] 같은 시간대(예: 5분 이내)의 연속 메시지는 마지막 메시지에만 타임스탬프를 표시한다.
- [ ] 모바일에서도 타임스탬프가 잘 보인다.

**Tailwind 구현 메모**:
- 타임스탬프는 `text-xs text-slate-400`로 작고 차분한 스타일
- 위치는 `self-end mt-1` 또는 `absolute bottom-1 right-2`
- 포맷은 `new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })` 사용
- 상대 시간은 "방금 전", "5분 전" 등으로 표시 가능

**Accessibility 메모**:
- 타임스탬프는 `aria-label`로 "오후 3시 10분" 등 명확한 시간 제공
- 스크린 리더가 시간 정보를 읽을 수 있도록 시맨틱 마크업

---

### US-CHAT-008: 보호 구간 배지 표시
**목표**: 보호 구간 상태를 가볍게 알려준다.

**범위**:
- 배지/텍스트 표시
- 헤더 또는 메시지 영역 상단에 배지

**제외 사항**:
- 실제 보호 구간 감지 로직 (에픽 3에서 구현)
- 크레딧 차감 중단 로직

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] 과금 중단이 명확히 전달된다.
- [ ] 긴급성을 과장하지 않는다.
- [ ] 배지는 차분한 색상으로 표시된다 (예: `bg-indigo-900/40`).
- [ ] 배지 텍스트는 "보호 구간" 또는 "과금 없이 대화 중" 등 중립적 표현.
- [ ] 배지는 필요할 때만 표시되고, 항상 보이지 않는다.

**Tailwind 구현 메모**:
- 배지는 `Badge` 컴포넌트 사용 (`variant="secondary"`)
- 스타일은 `bg-indigo-900/40 text-slate-300 border-white/5`
- 위치는 헤더 하단 또는 메시지 영역 상단
- `animate-in fade-in`으로 부드럽게 표시

**Accessibility 메모**:
- 배지는 `aria-label="보호 구간 활성화됨"` 제공
- `role="status"` 또는 `aria-live="polite"`로 상태 변경 알림

---

### US-CHAT-009: 대화 종료 진입 UI
**목표**: 사용자가 언제든 대화를 종료할 수 있음을 제공한다.

**범위**:
- 종료 버튼 위치/스타일
- 종료 확인 모달/다이얼로그 (선택적)
- 세션 종료 로직

**제외 사항**:
- 페이먼트 시스템 연동
- 크레딧 환불 로직

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 종료 버튼은 찾기 쉽지만 과하게 강조되지 않는다.
- [ ] 비판단적 문구로 안내한다.
- [ ] 종료 버튼은 헤더 또는 하단 영역에 배치된다.
- [ ] 클릭 시 확인 다이얼로그가 표시되거나 바로 종료된다.
- [ ] 종료 후 세션 목록으로 이동하거나 홈으로 리다이렉트된다.

**Tailwind 구현 메모**:
- 버튼은 `variant="ghost"` 또는 `variant="outline"`으로 최소 강조
- 텍스트는 "대화 종료" 또는 "지금 마무리하기" 등 중립적 표현
- 확인 다이얼로그는 `Card` 컴포넌트로 모달 스타일
- 종료 후 `router.push('/')` 또는 `router.push('/chat')`로 이동

**Accessibility 메모**:
- 버튼은 `aria-label="대화 종료"` 제공
- 확인 다이얼로그는 `role="dialog"` 및 `aria-labelledby` 사용
- 키보드로 ESC 키로 닫기 가능

---

### US-CHAT-010: 대화 재개 메시지
**목표**: 재진입 시 자연스럽게 대화를 이어갈 수 있도록 한다.

**범위**:
- 재개 안내 메시지
- 시간 간격 계산 및 표시
- 시스템 메시지로 표시

**제외 사항**:
- 복잡한 시간대 처리
- 세션 자동 만료 로직

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 시간 간격을 부드럽게 인정하는 문구가 포함된다.
- [ ] 결론을 강요하지 않는다.
- [ ] 재개 메시지는 시스템 메시지로 표시된다 (`role="system"` 또는 별도 스타일).
- [ ] 시간 간격이 짧으면(예: 5분 이내) 재개 메시지를 표시하지 않는다.
- [ ] 메시지는 "잠시 쉬다 오셨네요" 등 따뜻하고 중립적인 톤이다.

**Tailwind 구현 메모**:
- 재개 메시지는 `lib/text/system/notices.ts`에서 관리
- 재개 메시지는 `bg-slate-800/40 text-slate-400 text-xs italic`로 시스템 메시지 스타일
- 메시지 목록 중간에 삽입되거나 상단에 배지 형태로 표시
- 시간 계산은 `new Date()`와 `lastMessageTime` 비교
- 포맷은 "잠시 쉬다 오셨네요" 또는 "다시 돌아오셨군요" 등

**Accessibility 메모**:
- 재개 메시지는 `role="status"` 또는 `aria-label="대화 재개"` 제공
- 스크린 리더가 "시스템 메시지"로 인식할 수 있도록 명확한 마크업

---

### US-CHAT-011: 사용 중 AI/모델 표시
**목표**: 대화 중 어떤 AI/모델이 사용되는지 은은하게 표시한다.

**범위**:
- 우측 하단에 작게 표시
- 공급자명/모델명 표기 (예: `openai/gpt-4o`)
- 시각적으로 눈에 거슬리지 않는 톤

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] 사용 중 AI/모델이 우측 하단에 표시된다.
- [ ] 텍스트는 작고 은은하여 대화 흐름을 방해하지 않는다.
- [ ] 표시 문자열은 `provider/model` 형태다.

**Tailwind 구현 메모**:
- 위치는 `absolute bottom-3 right-4`
- 스타일은 `text-[10px] text-slate-400/70`

**Accessibility 메모**:
- `pointer-events-none`으로 인터랙션 방해 최소화

 
---  
 
## 3. 구현 ?�황 (기능 ?�함)  
 
> 기�?: / 진입 -> /chat ?�???�름까�????�작 ?�함. UI???�성 기�?, ?�이??AI ?�동?� ?�재 구현 기�??�로 ?�시.  
 
- **US-CHAT-001 ?�르?�나 ?�택 진입 UX**: 구현 ?�료 (pp/page.tsx, pp/chat/page.tsx)  
- **US-CHAT-002 ?�르?�나�??�영 메시지**: 구현 ?�료 (server/actions/chat.ts, lib/ai/personas.ts)  
- **US-CHAT-003 ?�르?�나�?고유 ??�?질문 ?��???*: 구현 ?�료 (lib/ai/personas.ts, lib/ai/chat.ts)  
- **US-CHAT-004 비판?�적 AI ?�답 ?�성**: 구현 ?�료 (lib/ai/chat.ts)  
- **US-CHAT-005 메시지 ?�송 �??�시**: 구현 ?�료 (pp/chat/page.tsx, components/chat/input-panel.tsx)  
- **US-CHAT-006 AI ?�답 지???�내**: 구현 ?�료 (components/chat/loading-indicator.tsx)  
- **US-CHAT-007 메시지 ?�?�스?�프 ?�시**: 부�?구현 (?�시�? 그룹??로직 미구?? (components/chat/message-bubble.tsx)  
- **US-CHAT-008 보호 구간 배�? ?�시**: UI ?��? 구현 (배�? ?��??�만 준�? ?�출 로직 ?�음)  
- **US-CHAT-009 ?�??종료 진입 UI**: 구현 ?�료 (components/chat/end-session.tsx)  
- **US-CHAT-010 ?�???�개 메시지**: 미구??
 
---  
 
## 3. 구현 ?�황 (기능 ?�함)  
 
> 기�?: / 진입 -> /chat ?�???�름까�????�작 ?�함. UI???�성 기�?, ?�이??AI ?�동?� ?�재 구현 기�??�로 ?�시.  
 
- **US-CHAT-001 ?�르?�나 ?�택 진입 UX**: 구현 ?�료 (pp/page.tsx, pp/chat/page.tsx)  
- **US-CHAT-002 ?�르?�나�??�영 메시지**: 구현 ?�료 (server/actions/chat.ts, lib/ai/personas.ts)  
- **US-CHAT-003 ?�르?�나�?고유 ??�?질문 ?��???*: 구현 ?�료 (lib/ai/personas.ts, lib/ai/chat.ts)  
- **US-CHAT-004 비판?�적 AI ?�답 ?�성**: 구현 ?�료 (lib/ai/chat.ts)  
- **US-CHAT-005 메시지 ?�송 �??�시**: 구현 ?�료 (pp/chat/page.tsx, components/chat/input-panel.tsx)  
- **US-CHAT-006 AI ?�답 지???�내**: 구현 ?�료 (components/chat/loading-indicator.tsx)  
- **US-CHAT-007 메시지 ?�?�스?�프 ?�시**: 부�?구현 (?�시�? 그룹??로직 미구?? (components/chat/message-bubble.tsx)  
- **US-CHAT-008 보호 구간 배�? ?�시**: UI ?��? 구현 (배�? ?��??�만 준�? ?�출 로직 ?�음)  
- **US-CHAT-009 ?�??종료 진입 UI**: 구현 ?�료 (components/chat/end-session.tsx)  
- **US-CHAT-010 ?�???�개 메시지**: 미구??
