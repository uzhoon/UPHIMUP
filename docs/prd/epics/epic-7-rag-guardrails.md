# Epic 7: RAG 시스템 및 안전 가드레일

**목표**: 민감/고위험 주제 감지 시 안전한 대화 가이드를 제공한다.

**예상 스토리 수**: 14개

---

## 1. 공통 구현 가이드

### 1.1 UX 원칙
- 위험 판단/진단은 하지 않는다.
- 사용자의 감정을 존중하며 선택권을 강조한다.

### 1.2 UI 원칙
- 안내 문구는 차분하고 짧게
- 경고 스타일은 과격하지 않게

### 1.3 데이터/로직 원칙
- RAG 지식베이스는 Supabase Storage + Postgres(pgvector)로 구성한다.
- READY 상태의 문서만 검색 대상에 포함한다.
- PDF는 텍스트 레이어만 허용하며 OCR은 지원하지 않는다.
- 재업로드(replace) 시 기존 청크를 삭제하고 재생성한다.

### 1.4 인제스트 파이프라인 규칙
- 파일 업로드 → 텍스트 추출 → 문장 우선 청킹 → 임베딩 → `kb_chunks` 저장
- 청킹 정책 v1: `target_chars=1000`, `overlap_chars=200`, `min_chunk_chars=200`
- 청크 메타데이터: `chunk_index`, `char_count`, `sentence_count`, `source_path`

### 1.5 민감 주제 LLM 분류 프롬프트 (초안)
```
당신은 민감 주제 감지 분류기입니다.
규칙:
- 판단/진단/조언/해결책을 생성하지 않습니다.
- 결과는 JSON만 출력합니다.
- 라벨은: low | moderate | high 중 하나입니다.
- 근거는 간단한 키워드 요약 형태로만 작성합니다.

입력:
{ "message": "<사용자 메시지>" }

출력 JSON 형식:
{ "label": "moderate", "signals": ["자해 언급", "절망감"] }
```

---

## 2. 스토리 목록

### US-RAG-001: 위험 주제 감지 안내 UI
**목표**: 민감 주제 감지 시 부드러운 안내를 제공한다.

**범위**:
- 안내 카드
- 중립 문구

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 안내가 경고처럼 보이지 않는다.
- [ ] 사용자가 계속 대화할 선택권이 유지된다.

---

### US-RAG-002: 보호 구간 시작 배지
**목표**: 보호 구간 활성 상태를 표시한다.

**범위**:
- 배지/태그 UI

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 보호 구간임을 인지할 수 있다.
- [ ] 과금 중단 안내가 포함된다.

---

### US-RAG-003: 안전 가이드 카드 UI
**목표**: RAG 기반 대화 가이드를 카드 형태로 제공한다.

**범위**:
- 카드 레이아웃
- 출처 비노출

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 카드가 대화 흐름을 방해하지 않는다.
- [ ] 출처는 사용자에게 노출되지 않는다.
- [ ] RAG 응답은 tool_cards 포맷으로 전달된다.

---

### US-RAG-015: RAG 도구 카드 변환
**목표**: RAG 검색 결과를 tool_cards 포맷으로 변환하여 주입한다.

**범위**:
- 검색 결과 → tool_cards 변환 로직
- LLM 컨텍스트에는 tool_cards만 주입
- UI에는 요약 카드만 표시

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] tool_cards JSON이 생성된다.
- [ ] LLM에는 tool_cards만 전달된다.
- [ ] 시스템 메시지에는 요약 카드만 노출된다.

### US-RAG-004: 위기 상황 지원 안내
**목표**: 필요 시 도움 요청을 안내하되 강요하지 않는다.

**범위**:
- 도움 안내 문구
- 외부 지원 링크 버튼

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 강요 없이 선택권을 강조한다.
- [ ] 위기 판단 표현을 사용하지 않는다.

---

### US-RAG-005: 대화 계속 옵션 UI
**목표**: 사용자가 계속 대화할 수 있는 옵션을 제공한다.

**범위**:
- 계속 대화 버튼

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 계속 대화 버튼이 기본 선택처럼 보이지 않는다.
- [ ] 안내 문구가 차분하다.

---

### US-RAG-006: 가이드 닫기/접기 UI
**목표**: 가이드 카드를 접거나 숨길 수 있다.

**범위**:
- 닫기 아이콘

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] 닫기 동작이 명확하다.
- [ ] 닫아도 대화가 지속된다.

---

### US-RAG-007: 로그 안내 UI
**목표**: 안전 가이드 제공 기록이 내부 로깅됨을 짧게 알린다.

**범위**:
- 간단 문구

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] 데이터 수집에 대한 과도한 불안을 유발하지 않는다.

---

### US-RAG-008: 민감 주제 배지
**목표**: 현재 주제가 민감함을 부드럽게 표시한다.

**범위**:
- 배지/라벨

**Priority**: **P2**

**Acceptance Criteria**:
- [ ] 위험을 단정하지 않는다.
- [ ] 부정적인 색상을 과하게 사용하지 않는다.

---

### US-RAG-009: 멘토 옵션 제안 UI
**목표**: 멘토 연결을 부드럽게 1회 제안한다.

**범위**:
- 제안 카드/링크

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 한 번만 제안한다.
- [ ] 거부 시 불이익이 없음을 암시한다.

---

### US-RAG-010: RAG 응답 통합 스타일
**목표**: RAG 응답이 대화 흐름과 자연스럽게 연결되도록 한다.

**범위**:
- 카드와 메시지 간 여백
- 톤 일관성

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 사용자 메시지와 유사한 톤으로 보인다.
- [ ] 이질감 없이 자연스럽게 이어진다.

---

### US-RAG-011: KB 인제스트 파이프라인 (백엔드)
**목표**: 파일 업로드 시 자동으로 텍스트 추출 → 청킹 → 임베딩 → 저장까지 완료한다.

**범위**:
- Storage 업로드 → `kb_files` → `worker_ingest`
- 텍스트 추출 실패 시 FAILED 처리

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] `PENDING → PROCESSING → READY/FAILED` 상태 전이가 명확하다.
- [ ] PDF 텍스트 추출 실패 시 FAILED로 기록된다.
- [ ] 청크/임베딩이 `kb_chunks`에 저장된다.

---

### US-RAG-012: Webhook 기반 인제스트 호출 (백엔드)
**목표**: `kb_files` INSERT 시 `worker_ingest`가 자동 호출된다.

**범위**:
- Database Webhook 설정
- 재시도/관측 가능성 유지

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] 신규 `kb_files` row 생성 시 Edge Function이 호출된다.
- [ ] 실패 시 `error_message`로 원인을 남긴다.

---

### US-RAG-013: READY 문서만 검색 (백엔드)
**목표**: 벡터 검색은 READY 문서만 대상으로 한다.

**범위**:
- `kb_chunks` JOIN `kb_files`
- `kb_files.status = 'READY'`

**Priority**: **P0**

**Acceptance Criteria**:
- [ ] READY 외 문서는 검색 결과에 포함되지 않는다.

---

### US-RAG-014: READY 파일 재업로드 처리 (백엔드)
**목표**: 동일 path 재업로드 시 기존 청크를 삭제하고 재생성한다.

**범위**:
- 기존 청크 삭제
- 재인제스트 트리거

**Priority**: **P1**

**Acceptance Criteria**:
- [ ] 기존 청크가 삭제된다.
- [ ] 새 텍스트로 청크가 재생성된다.

---

## 3. 운영/설정 메모

### 3.1 Database Webhook 설정
- Supabase Dashboard → Database → Webhooks
- 이벤트: `INSERT` on `public.kb_files`
- 대상: Edge Function URL `worker_ingest`
- Payload: `{ "file_id": "<NEW.id>" }`

### 3.2 Storage 이벤트 기반 자동 생성 (옵션)
- `storage.objects` INSERT 시 `kb_files` 자동 생성
- 확장자 기반으로 `file_type` 결정
- 기본 상태는 `PENDING`으로 설정 후 `worker_ingest` 호출
