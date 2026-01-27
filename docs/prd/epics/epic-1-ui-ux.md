# Epic 1: 프론트엔드 UI/UX 구현 (UI ONLY)

**목표**: 차분하고 비판단적인 디자인 원칙에 따라 모든 사용자 인터페이스를 구현하고, Tailwind CSS를 활용하여 반응형 웹 디자인을 적용한다.

**예상 스토리 수**: 18개

---

## 1. 공통 구현 가이드 (Technical Direction)

이 섹션은 모든 스토리에 공통적으로 적용되는 기술 표준입니다.

### 1.1 Tailwind CSS Technical Direction
-   **Config & Theme**: `tailwind.config.ts`의 `theme.extend`를 적극 활용하여 디자인 토큰을 중앙화한다.
    -   **Colors**: 자극적이지 않은 파스텔/뉴트럴 톤 위주 구성 (e.g., `slate-50` for bg, `slate-600` for subtle text).
    -   **Typography**: 가독성을 위한 `line-height` (leading-relaxed) 및 부드러운 폰트 웨이트 설정.
    -   **Radius**: 심리적 안정감을 주는 넉넉한 라운딩 처리 (`rounded-2xl`, `rounded-3xl`).
-   **Styling Strategy**:
    -   `clsx` 또는 `tailwind-merge`를 사용하여 조건부 스타일링을 관리한다.
    -   복잡한 컴포넌트(버튼, 인풋)는 `cva`(class-variance-authority) 패턴을 고려한다.
-   **Animations**: JS 애니메이션 라이브러리보다는 Tailwind 유틸리티(`transition-all duration-300 ease-out`, `animate-fade-in`)를 우선 사용한다.

### 1.2 Accessibility Principles (A11y)
-   **Keyboard Navigation**: 모든 인터랙티브 요소(버튼, 링크, 입력창)는 `Tab` 키로 접근 가능해야 하며, `focus-visible:ring`으로 포커스 상태를 명확히 표시한다.
-   **ARIA Attributes**: 시각적 정보만 제공하는 요소는 `aria-hidden="true"`, 기능적 버튼은 `aria-label`을 필수로 포함한다.
-   **Contrast**: 텍스트와 배경 간 명암비는 WCAG AA 기준(4.5:1)을 준수하되, 차분함을 해치지 않는 선에서 조정한다.
-   **Motion**: `prefers-reduced-motion` 미디어 쿼리를 지원하여 애니메이션 민감 사용자에게는 전환 효과를 최소화한다.

### 1.3 QA/Testing Checklist (UI Only)
-   [ ] **Responsive**: Mobile(375px), Tablet(768px), Desktop(1024px+) 브레이크포인트에서 레이아웃 깨짐 확인.
-   [ ] **Visual Regression**: 피그마/디자인 시안과 픽셀 퍼펙트보다는 "비례와 간격의 일관성" 확인.
-   [ ] **Interactions**: Hover, Active, Focus, Disabled 상태의 스타일이 모두 정의되었는가?
-   [ ] **Content Overflow**: 텍스트가 길어질 때 줄바꿈, 말줄임(...) 처리가 적절한가?

---

## 2. 스토리 목록 (User Journey Based)

### Phase 1: Foundations (기반 구축)

#### US-UI-017: 전역 스타일 및 디자인 시스템 구축
**목표**: 프로젝트 전반에 "차분함(Calmness)"을 부여하는 색상, 타이포그래피, 간격 시스템을 Tailwind Config에 적용한다.

**범위**:
- `tailwind.config.ts` 확장 (Colors, Fonts, Spacing, Radius)
- Reset CSS 및 기본 Body 스타일 (`bg-slate-50`, `text-slate-900`)
- 공통 컴포넌트용 기본 유틸리티 클래스 정의

**제외 사항**: 기능 구현

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] Primary, Secondary, Muted 등 시맨틱 컬러가 Tailwind theme에 정의되어야 한다.
- [ ] 기본 폰트가 적용되고, `antialiased` 처리가 되어야 한다.
- [ ] 모바일/데스크톱 반응형 브레이크포인트가 정의되어야 한다.
- [ ] 다크 모드(향후 고려)를 대비하여 색상 변수(CSS Variables) 기반으로 구성되면 좋다.

**Tailwind 구현 메모**:
- Background: 눈의 피로를 줄이는 `bg-slate-50` 또는 `bg-[#FDFDFD]` 사용.
- Typography: `tracking-tight`를 살짝 적용하여 현대적인 느낌 유지.

---

### Phase 2: Onboarding (첫 진입 ~ 페르소나 선택)

#### US-UI-012: 페르소나 선택 화면 레이아웃 퍼블리싱
**목표**: 사용자가 서비스에 진입했을 때 4개의 페르소나를 한눈에 보고 선택할 수 있는 그리드 레이아웃을 구현한다.

**범위**:
- 전체 화면 컨테이너 (Centering)
- 헤더 영역 (로고 및 안내 문구)
- 페르소나 카드 그리드 (Mobile: 1열/2열, Desktop: 4열)

**제외 사항**: 페르소나 선택 클릭 이벤트 핸들링 로직

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 모바일에서는 스크롤 가능한 세로 배치, 데스크톱에서는 중앙 정렬 가로 배치가 되어야 한다.
- [ ] 화면 크기가 변경되어도 그리드 간격(`gap`)이 일정하게 유지되어야 한다.
- [ ] 헤더 텍스트는 위압감을 주지 않는 크기와 두께여야 한다.

**Tailwind 구현 메모**:
- Layout: `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto`.
- Spacing: `p-4 md:p-8`로 여유 있는 패딩 적용.

#### US-UI-013: 페르소나 카드 컴포넌트 퍼블리싱
**목표**: 각 페르소나의 성격을 시각적으로 전달하고, 선택 시 피드백을 주는 카드 컴포넌트를 구현한다.

**범위**:
- 카드 컨테이너 (Shadow, Border, Radius)
- 아이콘/이미지 영역
- 텍스트 영역 (이름, 설명)
- Hover 및 Focus 상태 스타일

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] Hover 시 카드가 살짝 떠오르거나(`translate-y`) 배경색이 은은하게 변경되어야 한다.
- [ ] 카드의 텍스트 설명은 길이에 따라 자연스럽게 줄바꿈되어야 한다.
- [ ] 키보드 탭으로 카드에 포커스 진입 시 명확한 아웃라인이 표시되어야 한다.

**Tailwind 구현 메모**:
- Interactive: `hover:shadow-lg hover:-translate-y-1 transition-all duration-300`.
- Style: `border border-slate-200 bg-white rounded-2xl`.

#### US-UI-014: 화면 전환 애니메이션 퍼블리싱
**목표**: 페르소나 선택에서 채팅 화면으로 넘어갈 때, 끊김 없이 부드러운 전환 효과를 제공하여 심리적 안정감을 유지한다.

**범위**:
- 페이지 진입/이탈 애니메이션
- 페이드 아웃(Fade out) -> 페이드 인(Fade in)

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 화면 전환 시 깜빡임(Flicker) 없이 부드럽게(`opacity` 변경) 전환되어야 한다.
- [ ] 애니메이션 지속 시간은 너무 빠르지 않아야 한다 (e.g., 0.5s 이상).
- [ ] `prefers-reduced-motion` 사용자는 애니메이션이 생략되어야 한다.

**Tailwind 구현 메모**:
- Utility: `animate-in fade-in zoom-in-95 duration-500`.
- Logic 없이 CSS/Tailwind 클래스로만 진입 상태 표현 가능 여부 확인.

---

### Phase 3: Core Chat (핵심 대화 경험)

#### US-UI-001: 메인 채팅 레이아웃 퍼블리싱
**목표**: 헤더, 메시지 목록, 입력창이 조화롭게 배치된, 몰입감 있으면서도 답답하지 않은 채팅 화면을 구현한다.

**범위**:
- Fixed Header (Top)
- Scrollable Content Area (Middle)
- Fixed Input Area (Bottom)
- Max-width 컨테이너 (가독성 확보)

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 모바일 브라우저의 주소창/하단바 유무에 관계없이 입력창이 잘리지 않아야 한다 (`dvh` 고려).
- [ ] 메시지 영역은 스크롤 되더라도 헤더와 입력창은 고정되어야 한다.
- [ ] 채팅 컨텐츠는 중앙에 위치하며 적절한 좌우 여백을 가져야 한다.

**Tailwind 구현 메모**:
- Structure: `flex flex-col h-[100dvh]`.
- Content: `flex-1 overflow-y-auto p-4`.

#### US-UI-002: 메시지 버블 컴포넌트 퍼블리싱
**목표**: 사용자와 AI의 발화가 명확히 구분되되, 시각적 계층이 너무 강하지 않은(비판단적) 버블을 구현한다.

**범위**:
- User Bubble (Right aligned, subtle color)
- AI Bubble (Left aligned, neutral background)
- Timestamp (Small, muted text)

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 사용자와 AI 버블의 배경색이 구분되어야 한다 (e.g., Primary Light vs White/Gray).
- [ ] 긴 텍스트가 입력되어도 버블이 레이아웃을 깨지 않아야 한다 (`break-words`).
- [ ] 메시지 등장 시 부드러운 Slide-up 또는 Fade-in 효과가 있어야 한다.

**Tailwind 구현 메모**:
- Shape: `rounded-2xl rounded-tr-sm` (User) vs `rounded-2xl rounded-tl-sm` (AI).
- Animation: `animate-slide-up-fade`.

#### US-UI-003: 입력 패널 퍼블리싱
**목표**: 사용자가 긴 고민을 털어놓을 수 있도록 충분한 공간과 편안함을 주는 입력 영역을 구현한다.

**범위**:
- Textarea (Auto-growing 스타일 대응)
- 전송 버튼 (Icon based)
- 입력창 컨테이너 (Shadow, Border)

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 입력창에 포커스 시 테두리 색상이 부드럽게 변경되어야 한다.
- [ ] 전송 버튼은 입력 내용이 있을 때만 활성화된 시각적 상태(색상 진하게)를 가져야 한다.
- [ ] 모바일에서 키보드가 올라왔을 때 입력창 위치가 적절해야 한다.

**Tailwind 구현 메모**:
- Style: `w-full bg-white border-slate-200 rounded-xl focus:ring-2 focus:ring-primary/20`.
- A11y: `placeholder:text-slate-400`.

#### US-UI-007: 빈 상태(Empty State) UI 퍼블리싱
**목표**: 대화 시작 전, 텅 빈 화면이 주는 막막함을 해소하고 따뜻한 환영 인사를 건네는 화면을 구현한다.

**범위**:
- 중앙 배치 일러스트/아이콘
- 웰컴 메시지 및 가이드 텍스트

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 화면 정중앙에 배치되어야 한다.
- [ ] 텍스트는 설명조가 아닌, 대화를 권유하는 부드러운 톤앤매너 스타일이어야 한다.
- [ ] 배경 요소와 조화롭게 어우러져야 한다.

**Tailwind 구현 메모**:
- Layout: `flex flex-col items-center justify-center h-full text-center space-y-4`.

#### US-UI-006: 로딩 상태 UI 퍼블리싱
**목표**: AI가 생각 중임을 나타내되, 사용자를 재촉하지 않는 차분한 로딩 인디케이터를 구현한다.

**범위**:
- Typing Indicator (점 3개 애니메이션)
- 스켈레톤 UI (선택적)

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 로딩 애니메이션은 규칙적이고 느린 속도로 움직여야 한다 (Calmness).
- [ ] 로딩 중에도 이전에 나눈 대화 내용은 가려지지 않아야 한다.

**Tailwind 구현 메모**:
- Animation: `animate-pulse` 또는 커스텀 `bounce` (delay 적용).

#### US-UI-004: "대화 종료" 버튼 퍼블리싱
**목표**: 언제든 대화를 끝낼 수 있음을 명확히 하되, 실수로 누르지 않도록 적절히 배치한다.

**범위**:
- 헤더 영역 내 버튼 배치
- 텍스트/아이콘 버튼 스타일

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 경고색(Red)을 너무 강하게 쓰지 않고, 중립적인 톤을 유지하되 구분은 되어야 한다.
- [ ] 호버 시 툴팁이나 배경색 변경으로 피드백을 주어야 한다.

**Tailwind 구현 메모**:
- Style: `text-slate-500 hover:text-rose-500 hover:bg-rose-50 transition-colors`.

#### US-UI-005: 멘토 연결 버튼 퍼블리싱
**목표**: AI 대화 중 필요 시 인간 멘토를 찾을 수 있는 '비상구' 역할을 하는 버튼을 구현한다.

**범위**:
- 헤더 우측 상단 또는 사이드바 내 배치
- 아이콘 중심의 미니멀한 디자인

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 대화 흐름을 방해하지 않는 크기와 위치여야 한다 (Non-Coercion).
- [ ] 아이콘은 '도움', '사람'을 연상시키는 직관적인 형태여야 한다.

#### US-UI-007: 오프라인 연결 메시지 카드
**목표**: 위험/반복 상황에서 사람 연결을 선택할 수 있도록 메시지 초안을 제공한다.

**범위**:
- 메시지 초안 카드 UI
- 상담교사/부모/멘토/담임 선택
- 복사 버튼

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 보호 구간 상태에서만 표시된다.
- [ ] 초안은 선택된 대상에 따라 변경된다.
- [ ] 복사 버튼이 동작한다.
- [ ] 강요하지 않는 문구가 포함된다.

---

#### US-UI-012: 멘토 대화함 UI
**목표**: 멘토별 대화 스레드를 한 곳에서 확인할 수 있는 대화함을 제공한다.

**범위**:
- 멘토 대화 목록 카드 (요청자 기준 그룹)
- 상태 배지(대기/답변/오류)
- 최근 메시지 미리보기
- 상태 표시 점(우측 상단, 위험도별 색상)

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 요청자 기준 대화 카드가 표시된다.
- [ ] 상태 배지가 표시된다.
- [ ] 최근 메시지 요약이 표시된다.
- [ ] 신규 대화가 있는 카드에 초록 점이 표시된다.
- [ ] 카드 클릭 시 해당 대화 상세 화면으로 이동한다.

---

### Phase 4: Session Management (히스토리 및 관리)

#### US-UI-008: 사이드바 레이아웃 퍼블리싱
**목표**: 지난 대화 기록에 접근할 수 있는 사이드바를 구현하여 대화의 연속성을 보장한다.

**범위**:
- 사이드바 패널 (Width 고정/가변)
- Backdrop (모바일 오버레이 시)
- 토글 버튼 (햄버거 메뉴)

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 모바일에서는 화면 전체 또는 80%를 덮는 오버레이 형태여야 한다.
- [ ] 데스크톱에서는 토글하거나 고정할 수 있는 형태여야 한다.
- [ ] Backdrop 클릭 시 사이드바가 닫히는 UI 구조여야 한다.

**Tailwind 구현 메모**:
- Desktop: `hidden md:flex md:w-80 border-r border-slate-100`.
- Mobile: `fixed inset-0 z-50`.

#### US-UI-011: 사이드바 애니메이션 퍼블리싱
**목표**: 사이드바가 열리고 닫힐 때 부드러운 슬라이딩 효과를 제공한다.

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] `transform: translateX`를 사용하여 성능 최적화된 애니메이션이어야 한다.
- [ ] 열림/닫힘 상태에 따라 Backdrop의 투명도가 부드럽게 조절되어야 한다.

**Tailwind 구현 메모**:
- Transition: `transition-transform duration-300 ease-in-out`.
- State: `translate-x-0` (Open) vs `-translate-x-full` (Closed).

#### US-UI-009: 세션 목록 컴포넌트 퍼블리싱
**목표**: 날짜별, 페르소나별로 정리된 세션 목록을 구현한다.

**범위**:
- 스크롤 가능한 목록 영역
- 날짜 구분선 (오늘, 어제, 지난 주 등)

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 스크롤 시 날짜 구분선이 명확해야 한다.
- [ ] 목록이 길어질 경우 스크롤바가 생기되, 디자인을 해치지 않아야 한다 (커스텀 스크롤바).

#### US-UI-010: 세션 카드 퍼블리싱
**목표**: 목록 내 개별 세션 아이템을 구현한다.

**범위**:
- 페르소나 아이콘
- 요약 텍스트 (말줄임 처리)
- 날짜/시간 표시
- 선택/호버 상태 스타일

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] 현재 활성화된 세션은 배경색으로 명확히 구분되어야 한다.
- [ ] 긴 제목이나 내용은 `truncate` 처리되어야 한다.

**Tailwind 구현 메모**:
- Text: `text-sm text-slate-600 truncate`.
- Active: `bg-slate-100 text-slate-900`.

---

### Phase 5: Systems & Polish (마무리 및 완성도)

#### US-UI-018: 에러 메시지 UI 퍼블리싱
**목표**: 시스템 오류나 네트워크 문제 발생 시 사용자를 당황시키지 않는 부드러운 에러 UI를 구현한다.

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] 에러 메시지는 붉은색 원색보다는 부드러운 톤(Rose/Orange)을 사용한다.
- [ ] 사용자가 취할 수 있는 행동(재시도 등)이 버튼으로 제공되어야 한다.

#### US-UI-015: 모바일 반응형 레이아웃 퍼블리싱 (통합 점검)
**목표**: 모든 화면 요소가 모바일 환경에서 터치하기 편하고 가독성이 좋은지 최종 점검하고 튜닝한다.

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 버튼과 링크의 터치 영역이 최소 44x44px 이상 확보되었는가?
- [ ] 폰트 크기가 모바일에서 너무 작지 않은가 (최소 14px-16px)?
- [ ] Safe Area(노치 영역 등)가 고려되었는가?

#### US-UI-016: 태블릿/데스크톱 반응형 레이아웃 퍼블리싱 (통합 점검)
**목표**: 큰 화면에서 여백이 너무 많거나 레이아웃이 어색하지 않은지 점검한다.

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 컨텐츠가 지나치게 가로로 늘어지지 않도록 `max-width`가 적절히 적용되었는가?
- [ ] 그리드 레이아웃이 화면 폭에 따라 적절히 열(Column) 수를 조정하는가?
