# UphimUp Tech Spec

## Technical Details

### Copy/Text Registry
- **목표**: 비기능 텍스트를 목적별로 분리하여 유지보수성과 일관성을 확보한다.
- **원칙**: UI/시스템/페르소나 문구는 코드 로직에서 분리하고 `lib/text/**`에서 관리한다.
- **구성**:
  - `lib/text/persona/*`: 페르소나 환영/로딩/systemPrompt
  - `lib/text/system/*`: 오류/안내/가드레일 문구
  - `lib/text/ui/*`: 라벨/상태/빈 상태 문구
- **참조 방식**: 컴포넌트/액션에서 문자열 리터럴 대신 상수 참조를 사용한다.


# Uphim - Technical Specification

## Source Tree Structure

```
uphim/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # 인증 관련 라우트 그룹
│   │   ├── login/
│   │   └── callback/
│   ├── (main)/                   # 메인 앱 라우트 그룹
│   │   ├── chat/
│   │   │   └── [sessionId]/
│   │   ├── history/
│   │   ├── credits/
│   │   ├── mentor/
│   │   └── settings/
│   ├── api/                      # API Route Handlers
│   │   ├── chat/
│   │   ├── payment/
│   │   │   ├── toss/
│   │   │   └── webhook/
│   │   └── email/
│   ├── layout.tsx
│   └── page.tsx
├── components/                   # React 컴포넌트
│   ├── ui/                       # 기본 UI 컴포넌트
│   ├── chat/                     # 채팅 관련 컴포넌트
│   ├── persona/                  # 페르소나 선택 컴포넌트
│   └── credits/                  # 크레딧 관련 컴포넌트
├── lib/                          # 유틸리티 및 설정
│   ├── db/                       # Drizzle ORM 설정
│   │   ├── index.ts              # DB 연결
│   │   └── schema/               # 스키마 정의
│   │       ├── users.ts
│   │       ├── sessions.ts
│   │       ├── messages.ts
│   │       ├── credits.ts
│   │       ├── memories.ts
│   │       ├── mentors.ts
│   │       └── payments.ts
│   ├── supabase/                 # Supabase 클라이언트
│   │   ├── client.ts
│   │   └── server.ts
│   ├── ai/                       # AI 관련 로직
│   │   ├── personas.ts
│   │   ├── chat.ts
│   │   ├── rag.ts
│   │   └── protected-conversation.ts  # 보호 구간 감지
│   ├── mentor/                   # 멘토 관련 로직
│   │   ├── guardrails.ts
│   │   └── intervention.ts
│   ├── content/                  # 콘텐츠 가드레일
│   │   └── guardrails.ts
│   ├── payment/                  # 결제 관련 로직
│   │   └── toss.ts
│   ├── email/                    # 이메일 관련 로직
│   │   └── resend.ts
│   └── utils/
├── server/                       # Server Actions
│   ├── actions/
│   │   ├── auth.ts
│   │   ├── chat.ts
│   │   ├── credits.ts
│   │   ├── payment.ts
│   │   ├── memory.ts
│   │   └── mentor.ts
│   └── validations/              # 입력 검증
├── types/                        # TypeScript 타입 정의
├── public/                       # 정적 파일
├── .env.local                    # 로컬 환경 변수
├── .env.example                   # 환경 변수 예시
├── drizzle.config.ts              # Drizzle 설정
├── next.config.js
├── package.json
└── tsconfig.json
```

---

## Technical Approach

### 아키텍처 개요

Uphim은 단순하고 명확한 SaaS 아키텍처를 따릅니다. Next.js App Router를 기반으로 한 모놀리식 구조로, 모든 비즈니스 로직은 서버 측에서 처리됩니다.

```
┌─────────────────────────────────────────────────────────┐
│                    Client (Browser)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   React UI   │  │  Components  │  │   Hooks      │  │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  │
└─────────┼─────────────────┼─────────────────┼──────────┘
          │                 │                 │
          └─────────────────┼─────────────────┘
                            │ HTTP Request
┌───────────────────────────┼───────────────────────────┐
│                    Next.js Server                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │Server Actions│  │Route Handlers│  │  Middleware  │ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘ │
│         │                 │                 │          │
│  ┌──────┴─────────────────┴─────────────────┴──────┐  │
│  │           Business Logic Layer                   │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐       │  │
│  │  │   AI     │  │ Payment  │  │  Email   │       │  │
│  │  │ Service  │  │ Service  │  │ Service  │       │  │
│  │  └────┬─────┘  └────┬─────┘  └────┬─────┘       │  │
│  └───────┼─────────────┼─────────────┼─────────────┘  │
└──────────┼─────────────┼─────────────┼────────────────┘
           │             │             │
    ┌──────┴──────┐      │      ┌──────┴──────┐
    │  Supabase   │      │      │   Resend    │
    │  (Auth + DB)│      │      │   (Email)   │
    └──────┬──────┘      │      └─────────────┘
           │             │
    ┌──────┴──────┐      │
    │  PostgreSQL │      │
    │  (via       │      │
    │  Drizzle)   │      │
    └─────────────┘      │
                         │
                  ┌──────┴──────┐
                  │Toss Payments│
                  │   (PG)      │
                  └─────────────┘
```

### 핵심 원칙

1. **인증은 Supabase로만 처리**: 모든 인증 로직은 Supabase Auth에 위임하며, Next.js는 세션 관리만 담당합니다.

2. **Drizzle ORM 단일 기준**: 데이터베이스 스키마 정의와 모든 쿼리는 Drizzle ORM을 통해서만 수행합니다.

3. **비즈니스 로직은 Next.js 서버**: Supabase는 인프라(Auth + DB)만 제공하며, 모든 비즈니스 로직은 Next.js 서버 액션이나 Route Handler에서 처리합니다.

4. **Server Actions 우선**: 클라이언트-서버 통신은 Server Actions를 우선 사용하고, 외부 API 연동이 필요한 경우에만 Route Handler를 사용합니다.

5. **동기 처리만 허용**: 장시간 작업은 고려하지 않으며, 모든 요청은 API 타임아웃 범위 내에서 처리됩니다.

6. **외부 서비스 책임 분리**: 이메일(Resend)과 결제(Toss Payments)는 각각의 서비스에 책임을 위임합니다.

---

## Implementation Stack

### Next.js (App Router, SSR)

**역할**: 
- 전체 애플리케이션의 프레임워크 및 런타임
- 서버 사이드 렌더링 및 클라이언트 사이드 상호작용 처리
- Server Actions를 통한 서버 로직 실행
- API Route Handlers를 통한 외부 서비스 연동

**주요 사용 영역**:
- 페이지 라우팅 및 레이아웃 관리
- Server Actions로 인증, 채팅, 결제 등 비즈니스 로직 처리
- Route Handlers로 결제 웹훅, 이메일 발송 등 외부 API 연동
- 미들웨어로 인증 상태 확인 및 리다이렉션

### Supabase

**역할**:
- 인증(Authentication) 전담
- PostgreSQL 데이터베이스 인프라 제공
- Row Level Security (RLS) 정책 관리

**주요 사용 영역**:
- Google 소셜 로그인 처리
- 사용자 세션 관리
- 데이터베이스 호스팅 및 연결 관리
- RLS를 통한 데이터 접근 제어

**제한사항**:
- 비즈니스 로직은 Next.js에서 처리
- 데이터 접근은 Drizzle ORM을 통해서만 수행

### Drizzle ORM

**역할**:
- 데이터베이스 스키마 정의 및 마이그레이션
- 타입 안전한 쿼리 작성
- 데이터베이스 접근의 단일 진입점

**주요 사용 영역**:
- 모든 테이블 스키마 정의 (`lib/db/schema/`)
- CRUD 작업 수행
- 관계형 데이터 조회
- 마이그레이션 관리

### PostgreSQL (Supabase)

**역할**:
- 모든 애플리케이션 데이터 저장
- 관계형 데이터 구조 관리

**주요 테이블**:
- `users`: 사용자 정보
- `sessions`: 채팅 세션
- `messages`: 메시지 히스토리
- `credits`: 크레딧 잔액 및 거래 내역
- `memories`: 장기 기억 데이터
- `mentor_requests`: 멘토 연결 요청

### Resend

**역할**:
- 이메일 발송 전담
- 트랜잭션 이메일 및 알림 발송

**주요 사용 영역**:
- 회원가입 환영 이메일
- 결제 완료 알림
- 멘토 연결 알림
- 비밀번호 재설정 (향후)

### Toss Payments

**역할**:
- 결제 처리 전담
- 결제 승인 및 웹훅 처리

**주요 사용 영역**:
- 크레딧 충전 결제 요청
- 결제 승인 처리
- 결제 실패 처리
- 웹훅을 통한 결제 상태 동기화

---

## Technical Details

### 데이터 흐름

#### 인증 흐름

```
1. 사용자가 Google 로그인 버튼 클릭
   ↓
2. Next.js Server Action: auth.login()
   ↓
3. Supabase Auth: signInWithOAuth('google')
   ↓
4. Google OAuth 인증 완료
   ↓
5. Supabase 콜백 URL로 리다이렉션
   ↓
6. Next.js /callback 라우트에서 세션 확인
   ↓
7. Drizzle ORM으로 users 테이블에 사용자 정보 저장/업데이트
   ↓
8. 클라이언트로 인증 상태 전달
```

#### 데이터베이스 접근 흐름

```
1. Next.js Server Action 또는 Route Handler에서 요청 수신
   ↓
2. Supabase 클라이언트로 인증 상태 확인
   ↓
3. Drizzle ORM을 통해 PostgreSQL 쿼리 실행
   ↓
4. 결과를 타입 안전하게 반환
   ↓
5. 클라이언트로 응답 전달
```

**예시 코드 구조**:
```typescript
// server/actions/chat.ts
import { db } from '@/lib/db';
import { messages } from '@/lib/db/schema/messages';
import { eq } from 'drizzle-orm';

export async function getMessages(sessionId: string) {
  const result = await db
    .select()
    .from(messages)
    .where(eq(messages.sessionId, sessionId));
  return result;
}
```

#### 이메일 발송 흐름

```
1. Next.js Server Action에서 이메일 발송 필요 시점 감지
   ↓
2. lib/email/resend.ts의 함수 호출
   ↓
3. Resend API로 이메일 발송 요청
   ↓
4. 발송 결과를 로그로 기록 (선택적)
   ↓
5. 성공/실패 상태 반환
```

**예시 코드 구조**:
```typescript
// lib/email/resend.ts
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendWelcomeEmail(to: string) {
  await resend.emails.send({
    from: 'Uphim <noreply@uphim.com>',
    to,
    subject: 'Welcome to Uphim',
    html: '<p>Welcome...</p>',
  });
}
```

#### 세션 단위 크레딧 차감 흐름

```
1. 사용자가 첫 메시지 전송
   ↓
2. Next.js Server Action: chat.startSession()
   ↓
3. 세션 생성 및 startedAt 기록
   ↓
4. 보호 구간 감지 로직 실행
   - 고위험/민감 주제 감지
   - 감정 강도 임계치 확인
   - 멘토 연결 직전 상태 확인
   ↓
5. 보호 구간이 아닌 경우:
   - 크레딧 잔액 확인
   - 세션 단위 크레딧 차감 (creditDeducted = true)
   - creditTransactions에 거래 기록
   ↓
6. 보호 구간인 경우:
   - isProtected = true 설정
   - 크레딧 차감 없음
   ↓
7. 세션 내 메시지 수 제한 없음 (15분 기본 지속 시간)
```

#### 결제 처리 흐름

```
1. 사용자가 크레딧 충전 버튼 클릭
   ↓
2. Next.js Server Action: payment.initiate()
   ↓
3. Drizzle ORM으로 결제 요청 레코드 생성 (pending 상태)
   ↓
4. Toss Payments API로 결제 요청
   ↓
5. 결제 페이지로 리다이렉션
   ↓
6. 사용자가 결제 완료
   ↓
7. Toss Payments가 웹훅으로 결제 결과 전송
   ↓
8. Next.js Route Handler: /api/payment/webhook/toss
   ↓
9. 웹훅 검증 및 결제 상태 확인
   ↓
10. Drizzle ORM으로 결제 상태 업데이트 (success/failed)
   ↓
11. 성공 시: credits 테이블에 크레딧 추가
   ↓
12. Resend로 결제 완료 이메일 발송
```

**예시 코드 구조**:
```typescript
// server/actions/payment.ts
import { tossPayments } from '@/lib/payment/toss';

export async function initiatePayment(amount: number, userId: string) {
  // 1. 결제 요청 레코드 생성
  const payment = await db.insert(payments).values({
    userId,
    amount,
    status: 'pending',
  });
  
  // 2. Toss Payments 결제 요청
  const tossResponse = await tossPayments.createPayment({
    amount,
    orderId: payment.id,
    successUrl: `${process.env.NEXT_PUBLIC_URL}/payment/success`,
    failUrl: `${process.env.NEXT_PUBLIC_URL}/payment/fail`,
  });
  
  return { paymentId: payment.id, redirectUrl: tossResponse.checkoutUrl };
}

// app/api/payment/webhook/toss/route.ts
export async function POST(request: Request) {
  const body = await request.json();
  
  // 웹훅 검증
  const isValid = await verifyTossWebhook(body);
  if (!isValid) return new Response('Unauthorized', { status: 401 });
  
  // 결제 상태 업데이트
  if (body.status === 'DONE') {
    await db.update(payments)
      .set({ status: 'success' })
      .where(eq(payments.id, body.orderId));
    
    // 크레딧 추가
    await db.update(credits)
      .set({ balance: sql`balance + ${body.amount}` })
      .where(eq(credits.userId, body.userId));
  }
  
  return new Response('OK');
}
```

### 데이터베이스 스키마 (Drizzle ORM)

#### users 테이블
```typescript
// lib/db/schema/users.ts
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  supabaseId: text('supabase_id').unique().notNull(),
  email: text('email').unique(),
  name: text('name'),
  isAnonymous: boolean('is_anonymous').default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});
```

#### sessions 테이블
```typescript
// lib/db/schema/sessions.ts
export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id),
  personaId: text('persona_id').notNull(),
  status: text('status').default('active'), // active, ended
  isProtected: boolean('is_protected').default(false), // 보호 구간 활성화 여부
  creditDeducted: boolean('credit_deducted').default(false), // 크레딧 차감 여부
  startedAt: timestamp('started_at').defaultNow(), // 세션 시작 시간
  createdAt: timestamp('created_at').defaultNow(),
  endedAt: timestamp('ended_at'),
});
```

#### messages 테이블
```typescript
// lib/db/schema/messages.ts
export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id').references(() => sessions.id).notNull(),
  role: text('role').notNull(), // user, assistant
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
```

#### credits 테이블
```typescript
// lib/db/schema/credits.ts
export const credits = pgTable('credits', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  balance: integer('balance').default(0).notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const creditTransactions = pgTable('credit_transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  amount: integer('amount').notNull(), // 양수: 충전, 음수: 사용
  type: text('type').notNull(), // purchase, session_usage, bonus
  sessionId: uuid('session_id').references(() => sessions.id), // 세션 단위 차감 시 참조
  paymentId: uuid('payment_id').references(() => payments.id),
  createdAt: timestamp('created_at').defaultNow(),
});
```

#### memories 테이블
```typescript
// lib/db/schema/memories.ts
export const memories = pgTable('memories', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  type: text('type').notNull(), // tone_preference, recurring_topic, sensitive_area
  content: jsonb('content').notNull(),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
});
```

#### payments 테이블
```typescript
// lib/db/schema/payments.ts
export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  amount: integer('amount').notNull(),
  status: text('status').notNull(), // pending, success, failed
  tossPaymentKey: text('toss_payment_key'),
  createdAt: timestamp('created_at').defaultNow(),
  completedAt: timestamp('completed_at'),
});
```

#### mentor_requests 테이블
```typescript
// lib/db/schema/mentors.ts
export const mentor_requests = pgTable('mentor_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  sessionId: uuid('session_id').references(() => sessions.id),
  type: text('type').notNull(), // async_message, reservation
  status: text('status').default('pending'), // pending, matched, completed
  mentorId: uuid('mentor_id').references(() => mentors.id),
  createdAt: timestamp('created_at').defaultNow(),
});

export const mentors = pgTable('mentors', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id).notNull(),
  onboardingCompleted: boolean('onboarding_completed').default(false),
  onboardingCompletedAt: timestamp('onboarding_completed_at'),
  interventionFrequency: integer('intervention_frequency').default(0), // 개입 빈도 추적
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
});
```

### 환경 변수 구조

```bash
# .env.example

# Next.js
NEXT_PUBLIC_URL=http://localhost:3000

# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Database (Drizzle)
DATABASE_URL=postgresql://user:password@host:port/database

# Resend
RESEND_API_KEY=re_xxxxxxxxxxxxx

# Toss Payments
TOSS_PAYMENTS_SECRET_KEY=live_sk_xxxxxxxxxxxxx
TOSS_PAYMENTS_CLIENT_KEY=live_ck_xxxxxxxxxxxxx
TOSS_PAYMENTS_WEBHOOK_SECRET=your_webhook_secret

# AI (LLM Provider)
AI_API_KEY=your_ai_api_key
AI_MODEL=gpt-4

# RAG
RAG_VECTOR_DB_URL=your_vector_db_url
```

---

## Development Setup

### 필수 요구사항

- Node.js 18.x 이상
- pnpm 8.x 이상
- PostgreSQL 14.x 이상 (Supabase 사용 시 자동 제공)
- Supabase 계정
- Toss Payments 계정
- Resend 계정

### 초기 설정

1. **프로젝트 생성**
```bash
pnpm create next-app@latest uphim --typescript --tailwind --app
cd uphim
```

2. **의존성 설치**
```bash
pnpm add drizzle-orm @supabase/supabase-js @supabase/ssr resend @toss/payments
pnpm add -D drizzle-kit @types/node
```

3. **환경 변수 설정**
```bash
cp .env.example .env.local
# .env.local 파일을 편집하여 실제 값 입력
```

4. **Supabase 설정**
   - Supabase 프로젝트 생성
   - Google OAuth 제공자 설정
   - 데이터베이스 연결 정보 확인

5. **Drizzle 설정**
```typescript
// drizzle.config.ts
import type { Config } from 'drizzle-kit';

export default {
  schema: './lib/db/schema/**/*.ts',
  out: './drizzle',
  driver: 'pg',
  dbCredentials: {
    connectionString: process.env.DATABASE_URL!,
  },
} satisfies Config;
```

6. **스키마 마이그레이션**
```bash
pnpm drizzle-kit generate
pnpm drizzle-kit migrate
```

7. **개발 서버 실행**
```bash
pnpm dev
```

---

## Implementation Guide

### Epic별 구현 순서

#### Epic 1: 인증 및 기본 사용자 관리

1. Supabase 클라이언트 설정 (`lib/supabase/`)
2. Drizzle 스키마 정의 (`lib/db/schema/users.ts`)
3. 인증 Server Actions 구현 (`server/actions/auth.ts`)
4. 로그인/콜백 페이지 구현 (`app/(auth)/`)
5. 미들웨어로 인증 상태 확인

#### Epic 2: 결제 및 크레딧 시스템

1. Drizzle 스키마 정의 (`lib/db/schema/credits.ts`)
   - sessions 테이블에 보호 구간 관련 필드 추가 (isProtected, creditDeducted, startedAt)
   - creditTransactions에 sessionId 필드 추가
2. Toss Payments 연동 (`lib/payment/toss.ts`)
3. 결제 Server Actions 구현 (`server/actions/payment.ts`)
4. 결제 웹훅 Route Handler 구현 (`app/api/payment/webhook/toss/`)
5. 세션 단위 크레딧 차감 로직 구현 (`server/actions/chat.ts`)
6. 보호 구간 감지 로직 구현 (`lib/ai/protected-conversation.ts`)
7. 크레딧 UI 컴포넌트 구현 (`components/credits/`)
   - 크레딧 잔액은 기본 UI에서 숨김, 특정 시점(충전 페이지, 설정)에만 노출

#### Epic 3: AI 페르소나 시스템 및 채팅 엔진

1. 페르소나 정의 (`lib/ai/personas.ts`)
2. Drizzle 스키마 정의 (`lib/db/schema/sessions.ts`, `messages.ts`)
3. 채팅 Server Actions 구현 (`server/actions/chat.ts`)
4. AI 응답 생성 로직 (`lib/ai/chat.ts`)
5. 채팅 UI 컴포넌트 구현 (`components/chat/`)

#### Epic 7: 멘토 연결 시스템

1. Drizzle 스키마 정의 (`lib/db/schema/mentors.ts`)
   - 멘토 온보딩 상태 관리
   - 멘토 입력 가이드 템플릿
   - 멘토 개입 빈도 추적
2. 멘토 연결 Server Actions 구현 (`server/actions/mentor.ts`)
3. 멘토 입력 UI 구현 (`components/mentor/`)
   - 질문·반영 중심 가이드 고정 노출
   - 전체 대화 원문은 기본 제공하지 않음
4. 멘토 개입 빈도 자동 조정 로직 (`lib/mentor/intervention.ts`)
5. 멘토 피드백 수집 시스템

#### Epic 10: 윤리·가드레일 시스템

1. AI 역할 고정 시스템 (`lib/ai/guardrails.ts`)
   - 명령, 도덕적 판단, 해결책 제시 금지 검증
   - AI 응답 필터링 및 수정 로직
2. 멘토 역할 고정 시스템 (`lib/mentor/guardrails.ts`)
   - 전문 상담·치료·조언 금지 검증
   - 멘토 입력 필터링
3. 보호 구간 로직 구현 (`lib/ai/protected-conversation.ts`)
   - 고위험/민감 주제 감지
   - 감정 강도 임계치 계산
   - 멘토 연결 직전 상태 감지
4. 약관·UX 언어 일관성 관리 (`lib/content/guardrails.ts`)
   - 금지 용어 검증 (상담, 치료, 진단, 처방 등)
   - 시스템 전반의 언어 일관성 체크
5. 가드레일 모니터링 및 로깅

#### Epic 4-6, 8-9: 순차적 구현

각 Epic은 이전 Epic의 완료를 기반으로 순차적으로 구현합니다.

### 주요 구현 패턴

#### Server Action 패턴
```typescript
// server/actions/chat.ts
'use server';

import { db } from '@/lib/db';
import { getServerSession } from '@/lib/supabase/server';
import { sessions, messages } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function startSession(userId: string, personaId: string) {
  const session = await getServerSession();
  if (!session) throw new Error('Unauthorized');
  
  // 세션 생성
  const [newSession] = await db.insert(sessions).values({
    userId,
    personaId,
    status: 'active',
    startedAt: new Date(),
  }).returning();
  
  // 보호 구간 감지
  const isProtected = await checkProtectedConversation(userId);
  
  if (isProtected) {
    // 보호 구간 활성화
    await db.update(sessions)
      .set({ isProtected: true })
      .where(eq(sessions.id, newSession.id));
  } else {
    // 크레딧 차감 (세션 단위)
    const creditAmount = 1; // 세션당 크레딧
    await deductCredits(userId, creditAmount, newSession.id);
    
    await db.update(sessions)
      .set({ creditDeducted: true })
      .where(eq(sessions.id, newSession.id));
  }
  
  return newSession;
}

export async function sendMessage(sessionId: string, content: string) {
  const session = await getServerSession();
  if (!session) throw new Error('Unauthorized');
  
  // 세션 정보 확인
  const sessionData = await db.select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .limit(1);
  
  if (!sessionData[0]) throw new Error('Session not found');
  
  // 메시지 저장
  const [message] = await db.insert(messages).values({
    sessionId,
    role: 'user',
    content,
  }).returning();
  
  // AI 응답 생성 (보호 구간 여부에 따라 다른 로직)
  const aiResponse = await generateAIResponse(sessionId, content, sessionData[0].isProtected);
  
  // AI 응답 저장
  await db.insert(messages).values({
    sessionId,
    role: 'assistant',
    content: aiResponse,
  });
  
  return { message, aiResponse };
}

async function checkProtectedConversation(userId: string): Promise<boolean> {
  // 고위험/민감 주제 감지
  // 감정 강도 임계치 확인
  // 멘토 연결 직전 상태 확인
  // 위 조건 중 하나라도 해당하면 true 반환
  return false; // 구현 필요
}
```

#### Route Handler 패턴
```typescript
// app/api/payment/webhook/toss/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const body = await request.json();
  
  // 검증 및 처리
  // ...
  
  return NextResponse.json({ success: true });
}
```

---

## Testing Approach

### 단위 테스트

- Server Actions: 각 액션 함수의 입력/출력 검증
- 유틸리티 함수: 순수 함수의 로직 검증
- 스키마 검증: Drizzle 스키마의 타입 안전성 확인

### 통합 테스트

- 인증 플로우: 로그인부터 세션 생성까지
- 결제 플로우: 결제 요청부터 웹훅 처리까지
- 채팅 플로우: 세션 시작부터 AI 응답까지
- 세션 단위 크레딧 차감: 세션 시작 시 크레딧 차감 확인
- 보호 구간: 고위험 주제 감지 시 보호 구간 활성화 및 크레딧 미차감 확인
- 멘토 연결: 멘토 입력 가이드 및 역할 검증

### E2E 테스트

- 주요 사용자 여정 시나리오
- 결제 완료 플로우
- 멘토 연결 플로우

### 테스트 도구

- Vitest: 단위 테스트 및 통합 테스트
- Playwright: E2E 테스트
- MSW: API 모킹

---

## Deployment Strategy

### 배포 환경

- **프로덕션**: Vercel (Next.js 최적화)
- **데이터베이스**: Supabase (PostgreSQL)
- **이메일**: Resend
- **결제**: Toss Payments

### 배포 프로세스

1. **환경 변수 설정**
   - Vercel 대시보드에서 환경 변수 설정
   - Supabase 프로덕션 URL 및 키 설정
   - Toss Payments 프로덕션 키 설정

2. **데이터베이스 마이그레이션**
   ```bash
   pnpm drizzle-kit migrate
   ```

3. **빌드 및 배포**
   - GitHub에 푸시 시 자동 배포 (Vercel 연동)
   - 또는 Vercel CLI로 수동 배포

4. **모니터링**
   - Vercel Analytics
   - Supabase 대시보드
   - 에러 로깅 (Sentry 등)

### 보안 고려사항

- 환경 변수는 서버 사이드에서만 접근
- Supabase RLS 정책으로 데이터 접근 제어
- Toss Payments 웹훅 서명 검증
- HTTPS 강제

---

## 아키텍처 요약

Uphim은 Next.js App Router 기반의 모놀리식 SaaS 애플리케이션입니다. 인증과 데이터베이스 인프라는 Supabase에 위임하고, 모든 비즈니스 로직은 Next.js 서버에서 처리합니다. 데이터 접근은 Drizzle ORM을 단일 기준으로 하여 타입 안전성을 보장하며, 결제와 이메일은 각각 Toss Payments와 Resend에 책임을 분리합니다.

**주요 특징**:
- 세션 단위 크레딧 차감: 메시지 단위가 아닌 세션 시작 시 한 번만 차감하여 감정 표현을 위축시키지 않음
- 보호 구간 (Protected Conversation): 고위험/민감 주제 감지 시 자동으로 활성화되어 크레딧 차감 없이 대화 지속 가능
- 윤리적 가드레일: AI와 멘토의 역할을 구조적으로 고정하여 상담·치료 서비스로 오인되지 않도록 보호
- 멘토 역할 통제: 질문·반영 중심 가이드, 개입 빈도 자동 조정 등으로 멘토의 역할을 명확히 제한

이 구조는 단순하면서도 확장 가능하며, 향후 Epic 추가 시에도 재사용 가능한 구조를 제공합니다.
