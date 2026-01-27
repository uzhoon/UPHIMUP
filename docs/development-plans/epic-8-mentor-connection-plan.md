# Epic 8: 멘토 연결 시스템 개발 플랜

## 📋 개요

**목표**: 사용자의 대화 내용을 분석하여 MBTI 기반으로 가장 잘 맞는 멘토 Top3를 추천하고 연결할 수 있는 시스템을 제공한다.

**예상 개발 기간**: 2-3주 (P0 기준)

---

## 🎯 Phase 1: 데이터베이스 및 기본 구조 (Week 1, Day 1-2)

### Task 1.1: DB 스키마 생성 (US-MEN-001)
**파일**: `lib/db/schema/mentors.ts`, `lib/db/schema/mentor_matching_logs.ts`

**작업 내용**:
1. Drizzle ORM 스키마 정의
   - `mentors` 테이블: id, code (unique), display_name, mbti_type, group_name, keywords, intro, recommended_for, style_tags, tone_profile, contra_tags, opening_message, is_active, sort_order, timestamps
   - `mentor_matching_logs` 테이블: id, user_id (nullable), conversation_id, user_message_count, user_features (jsonb), candidates (jsonb, optional), top3 (jsonb), created_at
2. `lib/db/schema/index.ts`에 export 추가
3. Drizzle 마이그레이션 생성: `pnpm drizzle-kit generate`
4. 마이그레이션 적용: `pnpm drizzle-kit push` 또는 SQL 직접 실행

**예상 시간**: 2시간

**체크리스트**:
- [ ] mentors 테이블 생성 (code unique 제약 포함)
- [ ] mentor_matching_logs 테이블 생성
- [ ] 외래키 관계 설정 (필요시)

---

### Task 1.2: 표준 태그 상수 정의 (US-MEN-002)
**파일**: `lib/ai/mentor-tags.ts` (신규)

**작업 내용**:
1. STYLE_TAGS 상수 배열 정의
   ```typescript
   export const STYLE_TAGS = [
     "공감", "정서지지", "비판없음", "섬세함", "느린페이스",
     "깊은이해", "경청", "통찰", "동기부여", "격려", "함께성장", "따뜻함",
     "활기", "유연함", "가능성발견", "환기", "분석정리", "로드맵", "장기플랜",
     "해결중심", "직설", "멘탈코칭", "관점전환", "틀깨기", "솔루션제안",
     "유쾌한티키타카", "루틴회복", "현실점검", "꾸준함", "책임감",
     "세심한배려", "조용한경청", "인내", "부드러움", "확실한가이드",
     "효율", "학교생활팁", "현실조언", "관계회복", "친근함", "용기부여",
     "담백함", "강요없음", "쿨함", "감성공유", "취향존중", "여유", "정서유대",
     "행동파", "에너지", "기분전환", "해피바이러스", "즉흥"
   ] as const;
   ```
2. NEED_TYPES 상수 배열 정의
   ```typescript
   export const NEED_TYPES = [
     "공감", "해결", "루틴회복", "동기부여", "관계회복", "환기", "정리/분석"
   ] as const;
   ```
3. 매핑 테이블: `NEED_TYPE_TO_TAGS` (Map 또는 Record)
   - 예: "공감" → ["공감", "정서지지", "경청", "따뜻함"]
   - 예: "해결" → ["해결중심", "분석정리", "로드맵", "솔루션제안"]

**예상 시간**: 1시간

**체크리스트**:
- [ ] STYLE_TAGS 상수 정의
- [ ] NEED_TYPES 상수 정의
- [ ] 매핑 테이블 구현
- [ ] TypeScript 타입 정의

---

### Task 1.3: 멘토 Seed 데이터 준비 및 삽입 (US-MEN-003)
**파일**: `scripts/seed-mentors.ts` (신규), `data/mentors.json` (선택)

**작업 내용**:
1. 16개 MBTI 유형별 멘토 데이터 준비
   - 각 유형마다: code, display_name, mbti_type, group_name, keywords, intro, recommended_for, style_tags (표준 목록에서 선택), tone_profile, contra_tags, opening_message
2. Seed 스크립트 작성 (upsert 방식)
   ```typescript
   // code 기준으로 upsert
   await db.insert(mentors).values(data)
     .onConflictDoUpdate({ target: mentors.code, set: { ... } });
   ```
3. 스크립트 실행: `npx tsx scripts/seed-mentors.ts`

**예상 시간**: 4시간 (데이터 준비 3시간 + 스크립트 작성 1시간)

**체크리스트**:
- [ ] 16개 MBTI 유형 데이터 준비
- [ ] 각 멘토의 style_tags가 표준 목록에서 선택됨
- [ ] Seed 스크립트 upsert 구현
- [ ] 재실행 안전성 테스트

---

## 🎯 Phase 2: 매칭 로직 구현 (Week 1, Day 3-5)

### Task 2.1: 사용자 메시지 필터링 유틸 (US-MEN-004)
**파일**: `lib/ai/mentor-matching.ts` (신규)

**작업 내용**:
1. `extractUserMessages()` 함수 구현
   ```typescript
   export function extractUserMessages(
     messages: Array<{ role: string; content: string }>
   ): Array<{ role: 'user'; content: string }> {
     return messages
       .filter(msg => msg.role === 'user')
       .map(msg => ({ role: 'user' as const, content: msg.content }));
   }
   ```

**예상 시간**: 30분

**체크리스트**:
- [ ] `role === 'user'`만 필터링
- [ ] 타입 안전성 보장

---

### Task 2.2: 사용자 특징 추출 로직 (US-MEN-006)
**파일**: `lib/ai/mentor-matching.ts` (추가)

**작업 내용**:
1. `extractUserFeatures()` 함수 구현
   - LLM 기반 특징 추출 (우선)
   - Fallback: 규칙 기반 추출
2. LLM 프롬프트 설계
   ```typescript
   const prompt = `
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
   `;
   ```
3. 규칙 기반 Fallback 구현
   - 키워드 매칭으로 기본값 반환

**예상 시간**: 4시간

**체크리스트**:
- [ ] LLM 기반 추출 구현
- [ ] 규칙 기반 fallback 구현
- [ ] 메시지 부족 시 기본값 반환
- [ ] JSON 스키마 검증

---

### Task 2.3: 멘토 매칭 스코어링 로직 (US-MEN-007)
**파일**: `lib/ai/mentor-matching.ts` (추가)

**작업 내용**:
1. `calculateMentorScores()` 함수 구현
   ```typescript
   function calculateMentorScores(
     userFeatures: UserFeatures,
     mentors: Mentor[]
   ): Array<{ mentor: Mentor; rawScore: number }> {
     return mentors
       .filter(m => m.is_active) // is_active=true만
       .map(mentor => {
         let score = 0;
         
         // need_type 일치: 태그당 +3
         userFeatures.need_type.forEach(need => {
           const matchingTags = NEED_TYPE_TO_TAGS[need] || [];
           matchingTags.forEach(tag => {
             if (mentor.style_tags.includes(tag)) score += 3;
           });
         });
         
         // emotional_state 보정
         if (userFeatures.emotional_state.includes("우울") || 
             userFeatures.emotional_state.includes("무거움")) {
           if (mentor.style_tags.includes("공감") || 
               mentor.style_tags.includes("정서지지") ||
               mentor.style_tags.includes("부드러움")) {
             score += 5;
           }
         }
         
         // directness_ok=false일 때 직설 태그 감점
         if (!userFeatures.conversation_preference.directness_ok) {
           if (mentor.style_tags.includes("직설")) score -= 10;
         }
         
         // topics 기반 가산점
         if (userFeatures.topics.includes("학교부적응") || 
             userFeatures.topics.includes("친구관계")) {
           if (mentor.style_tags.includes("관계회복") || 
               mentor.style_tags.includes("공감")) {
             score += 4;
           }
         }
         
         // contra_tags 충돌 감점
         // (contra_tags 로직 추가)
         
         return { mentor, rawScore: score };
       });
   }
   ```

**예상 시간**: 3시간

**체크리스트**:
- [ ] need_type 일치 점수 계산
- [ ] emotional_state 보정 로직
- [ ] directness_ok 체크
- [ ] topics 기반 가산점
- [ ] contra_tags 감점

---

### Task 2.4: 매칭율 계산 및 정규화 (US-MEN-008)
**파일**: `lib/ai/mentor-matching.ts` (추가)

**작업 내용**:
1. `calculateMatchPercentages()` 함수 구현
   ```typescript
   function calculateMatchPercentages(
     scoredMentors: Array<{ mentor: Mentor; rawScore: number }>
   ): Array<{ mentor: Mentor; matchPercent: number }> {
     // rawScore 기준으로 정렬
     const sorted = [...scoredMentors].sort((a, b) => b.rawScore - a.rawScore);
     const top3 = sorted.slice(0, 3);
     
     if (top3.length === 0) return [];
     
     // rawScore 범위 계산
     const maxScore = top3[0].rawScore;
     const minScore = top3[top3.length - 1].rawScore;
     const scoreRange = maxScore - minScore || 1;
     
     // 1위: 90~96%, 2위: 87~93%, 3위: 85~91%
     const ranges = [
       { min: 90, max: 96 },
       { min: 87, max: 93 },
       { min: 85, max: 91 }
     ];
     
     const percentages = top3.map((item, index) => {
       const range = ranges[index];
       // rawScore 비율에 따라 범위 내 위치 결정
       const ratio = index === 0 ? 1 : (item.rawScore - minScore) / scoreRange;
       const percent = Math.round(range.min + (range.max - range.min) * ratio);
       return { mentor: item.mentor, matchPercent: percent };
     });
     
     // +1 간격 보장
     if (percentages.length >= 2) {
       if (percentages[0].matchPercent <= percentages[1].matchPercent) {
         percentages[1].matchPercent = percentages[0].matchPercent - 1;
       }
     }
     if (percentages.length >= 3) {
       if (percentages[1].matchPercent <= percentages[2].matchPercent) {
         percentages[2].matchPercent = percentages[1].matchPercent - 1;
       }
     }
     
     // 85% 미만 필터링
     return percentages.filter(p => p.matchPercent >= 85);
   }
   ```

**예상 시간**: 2시간

**체크리스트**:
- [ ] rawScore 비율 반영
- [ ] +1 간격 보장 (p1 >= p2 + 1, p2 >= p3 + 1)
- [ ] 85% 미만 필터링
- [ ] 정수 반환

---

### Task 2.5: 추천 사유 생성 (US-MEN-009)
**파일**: `lib/ai/mentor-matching.ts` (추가)

**작업 내용**:
1. `generateRecommendationReasons()` 함수 구현
   - LLM 기반 생성 (우선)
   - Fallback: 템플릿 기반 생성
2. LLM 프롬프트 설계
   ```typescript
   const prompt = `
   사용자 특징과 멘토 스타일을 연결하여 추천 사유를 2~3문장으로 작성하세요.
   
   규칙:
   - 관찰 기반 표현만 사용 ("~해 보여요 / ~일 수 있어요")
   - 단정/진단 톤 금지
   - 사용자 원문 직접 인용 금지
   - 사용자 특징 1~2개 + 멘토 스타일 태그 연결
   
   사용자 특징: ${JSON.stringify(userFeatures)}
   멘토 스타일: ${mentor.style_tags.join(", ")}
   `;
   ```
3. 템플릿 기반 Fallback
   ```typescript
   const templates = [
     "현재 {emotional_state} 상태로 보이시는데, {mentor.display_name}님의 {style_tag} 스타일이 도움이 될 수 있어요.",
     "{need_type}이 필요해 보이시는데, {mentor.display_name}님은 {style_tag}로 잘 맞춰드릴 수 있을 것 같아요."
   ];
   ```

**예상 시간**: 3시간

**체크리스트**:
- [ ] LLM 기반 생성 구현
- [ ] 템플릿 기반 fallback 구현
- [ ] 단정 금지 규칙 적용
- [ ] 2~3문장 생성

---

## 🎯 Phase 3: API 및 UI 구현 (Week 2, Day 1-3)

### Task 3.1: 멘토 매칭 API Stub (US-MEN-005)
**파일**: `app/api/mentors/match/route.ts` (신규)

**작업 내용**:
1. POST 핸들러 생성
2. 임시 하드코딩 Top3 반환
   ```typescript
   export async function POST(req: Request) {
     const { conversationId, userId, messages } = await req.json();
     
     // 임시 하드코딩 응답
     return Response.json({
       top3: [
         {
           mentorId: "temp-1",
           mbtiType: "INFP",
           displayName: "상처 치유자",
           groupName: "Diplomats",
           styleTags: ["공감", "정서지지", "섬세함"],
           matchPercent: 92,
           reasons: ["임시 추천 사유 1", "임시 추천 사유 2"]
         },
         // ... 2개 더
       ],
       userFeatures: {}
     });
   }
   ```
3. 입력 검증

**예상 시간**: 1시간

**체크리스트**:
- [ ] POST 엔드포인트 생성
- [ ] 임시 Top3 반환
- [ ] 입력 검증

---

### Task 3.2: 멘토 매칭 API 완전 구현 (US-MEN-010)
**파일**: `app/api/mentors/match/route.ts` (Stub 교체)

**작업 내용**:
1. Stub을 완전 구현으로 교체
2. 파이프라인 구현:
   ```typescript
   // 1. 사용자 메시지 필터링
   const userMessages = extractUserMessages(messages);
   
   // 2. 특징 추출
   const userFeatures = await extractUserFeatures(userMessages);
   
   // 3. 멘토 조회 (is_active=true만)
   const mentors = await db.select().from(mentors).where(eq(mentors.isActive, true));
   
   // 4. 스코어링
   const scored = calculateMentorScores(userFeatures, mentors);
   
   // 5. 매칭율 계산
   const withPercent = calculateMatchPercentages(scored);
   
   // 6. 추천 사유 생성
   const top3 = await Promise.all(
     withPercent.slice(0, 3).map(async (item) => ({
       ...item,
       reasons: await generateRecommendationReasons(userFeatures, item.mentor)
     }))
   );
   
   // 7. 로그 저장 (비동기, 실패해도 계속)
   try {
     await db.insert(mentorMatchingLogs).values({
       userId,
       conversationId,
       userMessageCount: userMessages.length,
       userFeatures,
       top3
     });
   } catch (err) {
     console.error("Failed to save matching log:", err);
   }
   
   return Response.json({ top3, userFeatures });
   ```

**예상 시간**: 3시간

**체크리스트**:
- [ ] 전체 파이프라인 구현
- [ ] 로그 저장 (실패해도 계속)
- [ ] 에러 처리

---

### Task 3.3: 멘토 추천 모달 UI (US-MEN-011)
**파일**: `components/mentor/mentor-recommendation-modal.tsx` (신규), `components/mentor/mentor-card.tsx` (신규)

**작업 내용**:
1. 모달 컴포넌트 생성
   - 로딩 상태
   - Top3 카드 표시
   - "이 추천은 현재 대화(사용자 이야기)를 바탕으로" 라벨
2. 멘토 카드 컴포넌트
   - displayName, mbtiType, groupName
   - styleTags 일부(3~4개)
   - matchPercent 크게 표시
   - reasons 2~3문장
3. `app/chat/[persona]/page.tsx`에서 임시 모달을 실제 모달로 교체

**예상 시간**: 4시간

**체크리스트**:
- [ ] 모달 컴포넌트
- [ ] 멘토 카드 컴포넌트
- [ ] 로딩 상태
- [ ] 투명성 라벨

---

### Task 3.4: 에러 처리 및 엣지 케이스 (US-MEN-012)
**파일**: `app/api/mentors/match/route.ts`, `components/mentor/mentor-recommendation-modal.tsx`

**작업 내용**:
1. 사용자 메시지 부족 시 기본 추천
   ```typescript
   if (userMessages.length <= 1) {
     // 기본 추천 세트 반환 (매칭율 규칙 적용)
   }
   ```
2. mentors 테이블 비어있을 때 처리
3. LLM 실패 시 fallback
4. API 에러 시 사용자 메시지

**예상 시간**: 2시간

**체크리스트**:
- [ ] 메시지 부족 시 기본 추천
- [ ] mentors 비어있을 때 처리
- [ ] LLM fallback
- [ ] 에러 메시지

---

## 🎯 Phase 4: 테스트 및 품질보험 (Week 2, Day 4-5)

### Task 4.1: 테스트 작성 (US-MEN-015)
**파일**: `__tests__/mentor-matching.test.ts` (신규)

**작업 내용**:
1. 매칭율 규칙 테스트
   ```typescript
   test("매칭율은 85% 이상, +1 간격", () => {
     const result = calculateMatchPercentages([...]);
     expect(result[0].matchPercent).toBeGreaterThanOrEqual(85);
     expect(result[0].matchPercent).toBeGreaterThanOrEqual(result[1].matchPercent + 1);
     expect(result[1].matchPercent).toBeGreaterThanOrEqual(result[2].matchPercent + 1);
   });
   ```
2. 역전 방지 테스트
3. Seed upsert 테스트

**예상 시간**: 3시간

**체크리스트**:
- [ ] 매칭율 규칙 테스트
- [ ] 역전 방지 테스트
- [ ] Seed upsert 테스트

---

## 📊 전체 일정 요약

| Phase | 작업 | 예상 시간 | 누적 시간 |
|-------|------|-----------|-----------|
| Phase 1 | DB 스키마 및 Seed | 7시간 | 7시간 |
| Phase 2 | 매칭 로직 | 12.5시간 | 19.5시간 |
| Phase 3 | API 및 UI | 10시간 | 29.5시간 |
| Phase 4 | 테스트 | 3시간 | 32.5시간 |
| **총계** | | **32.5시간** | **약 4-5일** |

---

## 🚀 시작 순서 (권장)

1. **Task 1.1**: DB 스키마 생성 (2시간)
2. **Task 1.2**: 표준 태그 상수 정의 (1시간)
3. **Task 1.3**: Seed 데이터 삽입 (4시간)
4. **Task 2.1**: 사용자 메시지 필터링 (30분)
5. **Task 3.1**: API Stub 생성 (1시간) - **UI 연결 테스트용**
6. **Task 3.3**: 모달 UI (임시 모달을 실제로 교체) (4시간)
7. **Task 2.2**: 사용자 특징 추출 (4시간)
8. **Task 2.3**: 스코어링 로직 (3시간)
9. **Task 2.4**: 매칭율 계산 (2시간)
10. **Task 2.5**: 추천 사유 생성 (3시간)
11. **Task 3.2**: API 완전 구현 (3시간)
12. **Task 3.4**: 에러 처리 (2시간)
13. **Task 4.1**: 테스트 (3시간)

---

## ✅ 체크리스트 (P0 필수)

각 Task 완료 시 해당 체크리스트 항목을 확인하세요.
