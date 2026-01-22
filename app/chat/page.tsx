"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

const personaMap = {
  quiet: "조용한 질문자",
  warm: "따뜻한 공감자",
  gentle: "느긋한 동행자",
  clear: "맑은 탐색자",
} as const;

const personaIconMap = {
  quiet: "/icons/persona-quiet.jpg",
  warm: "/icons/persona-warm.jpg",
  gentle: "/icons/persona-gentle.jpg",
  clear: "/icons/persona-clear.jpg",
} as const;

const personaLabelToIcon: Record<string, string> = {
  "조용한 질문자": personaIconMap.quiet,
  "따뜻한 공감자": personaIconMap.warm,
  "느긋한 동행자": personaIconMap.gentle,
  "맑은 탐색자": personaIconMap.clear,
};

export default function ChatPage() {
  const searchParams = useSearchParams();
  const personaParam = searchParams.get("persona") ?? "quiet";
  const personaKey =
    (personaParam as keyof typeof personaMap) ?? "quiet";
  const personaLabel = personaMap[personaKey] ?? personaMap.quiet;
  const personaIcon = personaIconMap[personaKey] ?? personaIconMap.quiet;
  const isResume = searchParams.get("resume") === "1";

  const sessions = {
    today: [
      {
        id: "s1",
        title: "불안한 마음 정리",
        summary: "호흡이 가빠질 때 생각하는 것들",
        persona: "조용한 질문자",
        time: "09:10",
      },
    ],
    yesterday: [
      {
        id: "s2",
        title: "시험 전 긴장",
        summary: "마음을 진정시키는 루틴",
        persona: "따뜻한 공감자",
        time: "21:30",
      },
    ],
    lastWeek: [
      {
        id: "s3",
        title: "친구와의 거리",
        summary: "대화가 어색해진 이유",
        persona: "느긋한 동행자",
        time: "수요일",
      },
      {
        id: "s4",
        title: "진로 고민",
        summary: "어떤 선택이 나답게 느껴질까",
        persona: "맑은 탐색자",
        time: "월요일",
      },
    ],
  };

  const initialSessionId = isResume
    ? sessions.today.at(0)?.id ??
      sessions.yesterday.at(0)?.id ??
      sessions.lastWeek.at(0)?.id ??
      "new"
    : "new";
  const [activeSessionId, setActiveSessionId] = useState(initialSessionId);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const messagesBySession = useMemo(
    () => ({
      new: [
        {
          id: "m1",
          role: "assistant" as const,
          text: `${personaLabel}와 함께, 지금 마음을 천천히 살펴볼까요?`,
          time: "지금",
        },
      ],
      s1: [
        {
          id: "m1",
          role: "assistant" as const,
          text: "오늘 하루는 어떤 마음으로 시작했나요?",
          time: "09:12",
        },
        {
          id: "m2",
          role: "user" as const,
          text: "조금 불안했는데, 이제는 천천히 정리해보려고요.",
          time: "09:13",
        },
        {
          id: "m3",
          role: "assistant" as const,
          text: "그 마음을 그대로 두고, 불안이 어디에서 시작됐는지 같이 살펴볼까요?",
          time: "09:14",
        },
      ],
      s2: [
        {
          id: "m1",
          role: "assistant" as const,
          text: "시험 전에는 어떤 순간이 가장 크게 다가오나요?",
          time: "21:12",
        },
        {
          id: "m2",
          role: "user" as const,
          text: "시간이 부족할 것 같다는 생각이 먼저 떠올라요.",
          time: "21:13",
        },
        {
          id: "m3",
          role: "assistant" as const,
          text: "그 생각이 올라올 때 몸이나 호흡이 어떻게 변하는지 느껴지나요?",
          time: "21:14",
        },
      ],
      s3: [
        {
          id: "m1",
          role: "assistant" as const,
          text: "요즘 그 친구와의 거리가 느껴진다고 했지요.",
          time: "수요일",
        },
        {
          id: "m2",
          role: "user" as const,
          text: "예전처럼 편하게 말이 안 나오는 것 같아요.",
          time: "수요일",
        },
      ],
      s4: [
        {
          id: "m1",
          role: "assistant" as const,
          text: "진로를 떠올릴 때 가장 먼저 떠오르는 감정이 있나요?",
          time: "월요일",
        },
        {
          id: "m2",
          role: "user" as const,
          text: "기대도 있지만 불안이 더 커요.",
          time: "월요일",
        },
      ],
    }),
    [personaLabel]
  );

  const messages =
    messagesBySession[activeSessionId as keyof typeof messagesBySession] ??
    messagesBySession.new;

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <main className="flex flex-1 flex-col px-4 py-10 sm:px-6 lg:px-10 animate-in fade-in duration-500">
        <section className="mx-auto w-full max-w-6xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                대화 화면
              </p>
              <h1 className="text-xl font-semibold">메인 채팅</h1>
            </div>
            <Button
              variant="outline"
              size="sm"
              aria-label="세션 목록 열기"
              onClick={() => setIsSidebarOpen(true)}
            >
              세션 목록
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            {isSidebarOpen && (
              <div
                className="fixed inset-0 z-40 bg-foreground/20 lg:hidden"
                aria-hidden="true"
                onClick={() => setIsSidebarOpen(false)}
              />
            )}
            {isSidebarOpen && (
              <Card className="fixed inset-y-0 left-0 z-50 w-[85%] max-w-xs bg-card/95 p-5 shadow-soft-lg lg:hidden animate-in slide-in-from-left duration-300 overflow-x-hidden">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-muted-foreground">
                    세션 기록
                  </h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="세션 목록 닫기"
                    onClick={() => setIsSidebarOpen(false)}
                  >
                    닫기
                  </Button>
                </div>
                <div className="flex-1 space-y-5 overflow-y-auto pr-1">
                  <div>
                    <Badge variant="secondary" className="uppercase">
                      오늘
                    </Badge>
                    <div className="mt-3 space-y-3">
                      {!isResume && (
                        <Card className="rounded-2xl border-primary/20 bg-primary/10 px-3 py-4 text-sm text-foreground">
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-primary" />
                            <div className="h-6 w-6 overflow-hidden rounded-xl">
                              <Image
                                src={personaIcon}
                                alt={`${personaLabel} 아이콘`}
                                width={24}
                                height={24}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <p className="font-semibold text-foreground">
                              새 대화 시작
                            </p>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed">
                            {personaLabel}와 함께 새로 대화를 시작합니다.
                          </p>
                        </Card>
                      )}
                      {sessions.today.map((session) => (
                        <Button
                          key={session.id}
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setActiveSessionId(session.id);
                            setIsSidebarOpen(false);
                          }}
                          className={`h-auto w-full items-start rounded-2xl border px-3 py-4 text-left text-sm transition-colors whitespace-normal ${
                            session.id === activeSessionId
                              ? "border-primary/20 bg-primary/10 text-foreground"
                              : "border-border bg-background text-muted-foreground"
                          }`}
                          aria-label={`${session.title} 대화 재개`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-primary" />
                            <div className="h-6 w-6 overflow-hidden rounded-xl">
                              <Image
                                src={
                                  personaLabelToIcon[session.persona] ??
                                  personaIconMap.quiet
                                }
                                alt="세션 페르소나 아이콘"
                                width={24}
                                height={24}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <p className="min-w-0 font-semibold text-foreground break-words">
                              {session.title}
                            </p>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed break-words">
                            {session.summary}
                          </p>
                          <p className="mt-2 text-[11px] text-muted-foreground">
                            {session.persona} · {session.time}
                          </p>
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Badge variant="secondary" className="uppercase">
                      어제
                    </Badge>
                    <div className="mt-3 space-y-3">
                      {sessions.yesterday.map((session) => (
                        <Button
                          key={session.id}
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setActiveSessionId(session.id);
                            setIsSidebarOpen(false);
                          }}
                          className={`h-auto w-full items-start rounded-2xl border px-3 py-4 text-left text-xs transition-colors whitespace-normal ${
                            session.id === activeSessionId
                              ? "border-primary/20 bg-primary/10 text-foreground"
                              : "border-border bg-background text-muted-foreground"
                          }`}
                          aria-label={`${session.title} 대화 재개`}
                        >
                          <p className="min-w-0 font-semibold text-foreground break-words">
                            {session.title}
                          </p>
                          <p className="mt-2 leading-relaxed break-words">
                            {session.summary}
                          </p>
                          <p className="mt-2 text-[11px] text-muted-foreground">
                            {session.persona} · {session.time}
                          </p>
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Badge variant="secondary" className="uppercase">
                      지난주
                    </Badge>
                    <div className="mt-3 space-y-3">
                      {sessions.lastWeek.map((session) => (
                        <Button
                          key={session.id}
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            setActiveSessionId(session.id);
                            setIsSidebarOpen(false);
                          }}
                          className={`h-auto w-full items-start rounded-2xl border px-3 py-4 text-left text-xs transition-colors whitespace-normal ${
                            session.id === activeSessionId
                              ? "border-primary/20 bg-primary/10 text-foreground"
                              : "border-border bg-background text-muted-foreground"
                          }`}
                          aria-label={`${session.title} 대화 재개`}
                        >
                          <p className="min-w-0 font-semibold text-foreground break-words">
                            {session.title}
                          </p>
                          <p className="mt-2 leading-relaxed break-words">
                            {session.summary}
                          </p>
                          <p className="mt-2 text-[11px] text-muted-foreground">
                            {session.persona} · {session.time}
                          </p>
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            )}
            <Card className="hidden h-full flex-col bg-card/60 p-5 lg:flex overflow-x-hidden">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-muted-foreground">
                  세션 기록
                </h2>
                <Button variant="secondary" size="sm">
                  전체 보기
                </Button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto pr-1">
                <div>
                  <Badge variant="secondary" className="uppercase">
                    오늘
                  </Badge>
                  <div className="mt-3 space-y-3">
                    {!isResume && (
                      <Card className="rounded-2xl border-primary/20 bg-primary/10 px-3 py-4 text-sm text-foreground">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-primary" />
                          <div className="h-6 w-6 overflow-hidden rounded-xl">
                            <Image
                              src={personaIcon}
                              alt={`${personaLabel} 아이콘`}
                              width={24}
                              height={24}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <p className="font-semibold text-foreground">
                            새 대화 시작
                          </p>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed">
                          {personaLabel}와 함께 새로 대화를 시작합니다.
                        </p>
                      </Card>
                    )}
                    {sessions.today.map((session) => (
                      <Button
                        key={session.id}
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveSessionId(session.id)}
                        className={`h-auto w-full items-start rounded-2xl border px-3 py-4 text-left text-sm transition-colors whitespace-normal ${
                          session.id === activeSessionId
                            ? "border-primary/20 bg-primary/10 text-foreground"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                        aria-label={`${session.title} 대화 재개`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-primary" />
                          <div className="h-6 w-6 overflow-hidden rounded-xl">
                            <Image
                              src={
                                personaLabelToIcon[session.persona] ??
                                personaIconMap.quiet
                              }
                              alt="세션 페르소나 아이콘"
                              width={24}
                              height={24}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <p className="min-w-0 font-semibold text-foreground break-words">
                            {session.title}
                          </p>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed break-words">
                          {session.summary}
                        </p>
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          {session.persona} · {session.time}
                        </p>
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <Badge variant="secondary" className="uppercase">
                    어제
                  </Badge>
                  <div className="mt-3 space-y-3">
                    {sessions.yesterday.map((session) => (
                      <Button
                        key={session.id}
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveSessionId(session.id)}
                        className={`h-auto w-full items-start rounded-2xl border px-3 py-4 text-left text-xs transition-colors whitespace-normal ${
                          session.id === activeSessionId
                            ? "border-primary/20 bg-primary/10 text-foreground"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                        aria-label={`${session.title} 대화 재개`}
                      >
                        <p className="min-w-0 font-semibold text-foreground break-words">
                          {session.title}
                        </p>
                        <p className="mt-2 leading-relaxed break-words">
                          {session.summary}
                        </p>
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          {session.persona} · {session.time}
                        </p>
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <Badge variant="secondary" className="uppercase">
                    지난주
                  </Badge>
                  <div className="mt-3 space-y-3">
                    {sessions.lastWeek.map((session) => (
                      <Button
                        key={session.id}
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveSessionId(session.id)}
                        className={`h-auto w-full items-start rounded-2xl border px-3 py-4 text-left text-xs transition-colors whitespace-normal ${
                          session.id === activeSessionId
                            ? "border-primary/20 bg-primary/10 text-foreground"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                        aria-label={`${session.title} 대화 재개`}
                      >
                        <p className="min-w-0 font-semibold text-foreground break-words">
                          {session.title}
                        </p>
                        <p className="mt-2 leading-relaxed break-words">
                          {session.summary}
                        </p>
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          {session.persona} · {session.time}
                        </p>
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="flex min-h-[560px] flex-col">
              <header className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                    <div className="h-6 w-6 overflow-hidden rounded-xl">
                      <Image
                        src={personaIcon}
                        alt={`${personaLabel} 아이콘`}
                        width={24}
                        height={24}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    페르소나 · {personaLabel}
                  </div>
                  <h3 className="text-lg font-semibold text-foreground">
                    지금 머릿속을 정리해보는 중
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" aria-label="멘토 연결">
                    멘토 연결
                  </Button>
                  <Button variant="danger" size="sm" aria-label="대화 종료">
                    대화 종료
                  </Button>
                </div>
              </header>

              <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.role === "user"
                        ? "justify-end"
                        : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[75%] break-words rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-soft ${
                        message.role === "user"
                          ? "rounded-tr-sm bg-primary text-primary-foreground"
                          : "rounded-tl-sm bg-secondary text-foreground"
                      } animate-slide-up-fade`}
                    >
                      <p>{message.text}</p>
                      <p className="mt-2 text-[11px] text-primary-foreground/70">
                        {message.time}
                      </p>
                    </div>
                  </div>
                ))}

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <div className="flex gap-1 rounded-full bg-muted px-3 py-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground/60" />
                    <span
                      className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground/60"
                      style={{ animationDelay: "120ms" }}
                    />
                    <span
                      className="h-2 w-2 animate-pulse rounded-full bg-muted-foreground/60"
                      style={{ animationDelay: "240ms" }}
                    />
                  </div>
                  AI가 답변을 준비하고 있어요.
                </div>
              </div>

              <div className="border-t border-border px-6 py-4">
                <label className="sr-only" htmlFor="chat-input">
                  대화 입력
                </label>
                <div className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-3">
                  <Textarea
                    id="chat-input"
                    className="h-12 w-full border-0 bg-transparent px-0 py-0 text-sm leading-relaxed shadow-none"
                    placeholder="지금 느끼는 감정을 편하게 적어주세요."
                  />
                  <Button size="sm" aria-label="메시지 전송">
                    전송
                  </Button>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            <Card className="flex min-h-[200px] items-center justify-center border-dashed bg-card/40 p-8 text-center text-sm text-muted-foreground">
              <div className="space-y-3">
                <div className="mx-auto h-10 w-10 rounded-2xl bg-primary/10" />
                <p className="text-base font-medium text-foreground">
                  아직 대화를 시작하지 않았어요
                </p>
                <p>가볍게 인사하거나, 지금 떠오르는 생각을 적어보세요.</p>
              </div>
            </Card>
            <Card className="p-6 text-sm text-muted-foreground">
              <Badge variant="secondary" className="uppercase">
                상태 알림
              </Badge>
              <p className="mt-3 text-base font-medium text-foreground">
                연결이 잠시 불안정해요.
              </p>
              <p className="mt-2">
                답변이 느릴 수 있지만, 천천히 기다려도 괜찮아요.
              </p>
              <Button variant="danger" size="sm" className="mt-4">
                다시 시도
              </Button>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}
