"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

const personaMap = {
  mom: "조용한 질문자",
  teacher: "따뜻한 공감자",
  sibling: "느긋한 동행자",
  friend: "맑은 탐색자",
} as const;

const personaIconMap = {
  mom: "/icons/persona-elephant.jpg",
  teacher: "/icons/persona-dolphin.jpg",
  sibling: "/icons/persona-dog.jpg",
  friend: "/icons/persona-penguin.jpg",
} as const;

const personaLabelToIcon: Record<string, string> = {
  "조용한 질문자": personaIconMap.mom,
  "따뜻한 공감자": personaIconMap.teacher,
  "느긋한 동행자": personaIconMap.sibling,
  "맑은 탐색자": personaIconMap.friend,
};

export default function ChatPage() {
  const searchParams = useSearchParams();
  const personaParam = searchParams.get("persona") ?? "mom";
  const personaKey =
    (personaParam as keyof typeof personaMap) ?? "mom";
  const personaLabel = personaMap[personaKey] ?? personaMap.mom;
  const personaIcon = personaIconMap[personaKey] ?? personaIconMap.mom;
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
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-slate-900 via-indigo-950 to-black text-slate-100">
      <main className="flex flex-1 flex-col px-4 py-16 sm:px-6 lg:px-10 animate-in fade-in duration-500">
        <section className="mx-auto w-full max-w-6xl space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400">
                대화 화면
              </p>
              <h1 className="text-xl font-semibold text-slate-100">
                메인 채팅
              </h1>
            </div>
            <Button
              variant="outline"
              size="sm"
              type="button"
              aria-label="세션 목록 열기"
              aria-expanded={isSidebarOpen}
              aria-controls="session-sidebar"
              onClick={() => setIsSidebarOpen((open) => !open)}
            >
              세션 목록
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            {isSidebarOpen && (
              <div
                className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] lg:hidden"
                aria-hidden="true"
                onClick={() => setIsSidebarOpen(false)}
              />
            )}
            {isSidebarOpen && (
              <Card
                id="session-sidebar"
                className="fixed inset-y-0 left-0 z-50 w-[85%] max-w-xs bg-slate-900/80 p-5 shadow-xl shadow-black/40 lg:hidden animate-in slide-in-from-left duration-300 overflow-x-hidden backdrop-blur-sm"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-300">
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
                        <Card className="rounded-2xl border-white/10 bg-indigo-900/40 px-3 py-4 text-sm text-slate-100">
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-white/60" />
                            <div className="h-6 w-6 overflow-hidden rounded-xl">
                              <Image
                                src={personaIcon}
                                alt={`${personaLabel} 아이콘`}
                                width={24}
                                height={24}
                                className="h-full w-full object-cover opacity-90"
                              />
                            </div>
                            <p className="font-semibold text-slate-100">
                              새 대화 시작
                            </p>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-slate-300">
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
                              ? "border-white/10 bg-indigo-900/40 text-slate-100"
                              : "border-white/10 bg-slate-900/40 text-slate-300"
                          }`}
                          aria-label={`${session.title} 대화 재개`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-white/60" />
                            <div className="h-6 w-6 overflow-hidden rounded-xl">
                              <Image
                                src={
                                  personaLabelToIcon[session.persona] ??
                                  personaIconMap.mom
                                }
                                alt="세션 페르소나 아이콘"
                                width={24}
                                height={24}
                                className="h-full w-full object-cover opacity-90"
                              />
                            </div>
                            <p className="min-w-0 font-semibold text-slate-100 break-words">
                              {session.title}
                            </p>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-slate-300 break-words">
                            {session.summary}
                          </p>
                          <p className="mt-2 text-[11px] text-slate-400">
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
                              ? "border-white/10 bg-indigo-900/40 text-slate-100"
                              : "border-white/10 bg-slate-900/40 text-slate-300"
                          }`}
                          aria-label={`${session.title} 대화 재개`}
                        >
                          <p className="min-w-0 font-semibold text-slate-100 break-words">
                            {session.title}
                          </p>
                          <Badge variant="secondary" className="mt-2 uppercase">
                            요약
                          </Badge>
                          <p className="mt-2 leading-relaxed text-slate-300 break-words">
                            {session.summary}
                          </p>
                          <p className="mt-2 text-[11px] text-slate-400">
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
                              ? "border-white/10 bg-indigo-900/40 text-slate-100"
                              : "border-white/10 bg-slate-900/40 text-slate-300"
                          }`}
                          aria-label={`${session.title} 대화 재개`}
                        >
                          <p className="min-w-0 font-semibold text-slate-100 break-words">
                            {session.title}
                          </p>
                          <p className="mt-2 leading-relaxed text-slate-300 break-words">
                            {session.summary}
                          </p>
                          <p className="mt-2 text-[11px] text-slate-400">
                            {session.persona} · {session.time}
                          </p>
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
                    <p className="text-sm font-semibold text-slate-100">
                      세션 관리
                    </p>
                    <p className="mt-2 text-slate-400">
                      필요할 때만 종료하거나 삭제할 수 있어요.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <Button variant="ghost" size="sm">
                        종료하기
                      </Button>
                      <Button variant="ghost" size="sm">
                        삭제하기
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            )}
            <Card className="hidden h-full flex-col bg-slate-900/60 p-5 lg:flex overflow-x-hidden">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-300">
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
                      <Card className="rounded-2xl border-white/10 bg-indigo-900/40 px-3 py-4 text-sm text-slate-100">
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-white/60" />
                          <div className="h-6 w-6 overflow-hidden rounded-xl">
                            <Image
                              src={personaIcon}
                              alt={`${personaLabel} 아이콘`}
                              width={24}
                              height={24}
                              className="h-full w-full object-cover opacity-90"
                            />
                          </div>
                          <p className="font-semibold text-slate-100">
                            새 대화 시작
                          </p>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-300">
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
                            ? "border-white/10 bg-indigo-900/40 text-slate-100"
                            : "border-white/10 bg-slate-900/40 text-slate-300"
                        }`}
                        aria-label={`${session.title} 대화 재개`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full bg-white/60" />
                          <div className="h-6 w-6 overflow-hidden rounded-xl">
                            <Image
                              src={
                                personaLabelToIcon[session.persona] ??
                                personaIconMap.mom
                              }
                              alt="세션 페르소나 아이콘"
                              width={24}
                              height={24}
                              className="h-full w-full object-cover opacity-90"
                            />
                          </div>
                          <p className="min-w-0 font-semibold text-slate-100 break-words">
                            {session.title}
                          </p>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-300 break-words">
                          {session.summary}
                        </p>
                        <p className="mt-2 text-[11px] text-slate-400">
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
                            ? "border-white/10 bg-indigo-900/40 text-slate-100"
                            : "border-white/10 bg-slate-900/40 text-slate-300"
                        }`}
                        aria-label={`${session.title} 대화 재개`}
                      >
                        <p className="min-w-0 font-semibold text-slate-100 break-words">
                          {session.title}
                        </p>
                        <p className="mt-2 leading-relaxed text-slate-300 break-words">
                          {session.summary}
                        </p>
                        <p className="mt-2 text-[11px] text-slate-400">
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
                            ? "border-white/10 bg-indigo-900/40 text-slate-100"
                            : "border-white/10 bg-slate-900/40 text-slate-300"
                        }`}
                        aria-label={`${session.title} 대화 재개`}
                      >
                        <p className="min-w-0 font-semibold text-slate-100 break-words">
                          {session.title}
                        </p>
                        <Badge variant="secondary" className="mt-2 uppercase">
                          요약
                        </Badge>
                        <p className="mt-2 leading-relaxed text-slate-300 break-words">
                          {session.summary}
                        </p>
                        <p className="mt-2 text-[11px] text-slate-400">
                          {session.persona} · {session.time}
                        </p>
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
                  <p className="text-sm font-semibold text-slate-100">
                    세션 관리
                  </p>
                  <p className="mt-2 text-slate-400">
                    필요할 때만 종료하거나 삭제할 수 있어요.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Button variant="ghost" size="sm">
                      종료하기
                    </Button>
                    <Button variant="ghost" size="sm">
                      삭제하기
                    </Button>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="flex min-h-[560px] flex-col bg-slate-900/50">
              <header className="flex items-center justify-between gap-4 border-b border-white/5 px-6 py-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                    <div className="h-6 w-6 overflow-hidden rounded-xl">
                      <Image
                        src={personaIcon}
                        alt={`${personaLabel} 아이콘`}
                        width={24}
                        height={24}
                        className="h-full w-full object-cover opacity-90"
                      />
                    </div>
                    페르소나 · {personaLabel}
                  </div>
                  <h3 className="text-lg font-semibold text-slate-100">
                    지금 머릿속을 정리해보는 중
                  </h3>
                  <div className="mt-2 flex items-center gap-2">
                    <Badge variant="secondary">보호 구간</Badge>
                    <span className="text-xs text-slate-400">
                      이 구간에서는 크레딧이 줄지 않아요.
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button asChild variant="ghost" size="sm">
                    <a href="/">페르소나 변경</a>
                  </Button>
                  <Button variant="outline" size="sm" aria-label="멘토 연결">
                    멘토 연결
                  </Button>
                  <Button variant="danger" size="sm" aria-label="대화 종료">
                    대화 종료
                  </Button>
                </div>
              </header>

              <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
                {isResume && (
                  <Card className="border-white/10 bg-slate-900/60 p-4 text-sm text-slate-300">
                    이전 대화를 다시 이어가고 있어요. 천천히 시작해도
                    괜찮아요.
                  </Card>
                )}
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
                      className={`max-w-[75%] break-words rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xl shadow-black/20 ${
                        message.role === "user"
                          ? "rounded-tr-sm bg-indigo-500/20 text-slate-100"
                          : "rounded-tl-sm bg-slate-800/70 text-slate-100"
                      } animate-slide-up-fade`}
                    >
                      <p>{message.text}</p>
                      <p className="mt-2 text-[11px] text-slate-400">
                        {message.time}
                      </p>
                    </div>
                  </div>
                ))}

                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <div className="flex gap-1 rounded-full bg-white/5 px-3 py-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-slate-300/60" />
                    <span
                      className="h-2 w-2 animate-pulse rounded-full bg-slate-300/60"
                      style={{ animationDelay: "120ms" }}
                    />
                    <span
                      className="h-2 w-2 animate-pulse rounded-full bg-slate-300/60"
                      style={{ animationDelay: "240ms" }}
                    />
                  </div>
                  AI가 답변을 준비하고 있어요.
                </div>
              </div>

              <div className="border-t border-white/5 px-6 py-4">
                <label className="sr-only" htmlFor="chat-input">
                  대화 입력
                </label>
                <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                  <Textarea
                    id="chat-input"
                    className="h-12 w-full border-0 bg-transparent px-0 py-0 text-sm leading-relaxed text-slate-100 placeholder:text-slate-400 shadow-none"
                    placeholder="지금 느끼는 감정을 편하게 적어주세요."
                  />
                  <Button size="sm" aria-label="메시지 전송">
                    전송
                  </Button>
                </div>
                  <p className="mt-2 text-xs text-slate-400">
                    전송 후 입력창이 비워지고 대화가 이어집니다.
                  </p>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            <Card className="flex min-h-[200px] items-center justify-center border-dashed border-white/10 bg-slate-900/50 p-8 text-center text-sm text-slate-300">
              <div className="space-y-3">
                <div className="mx-auto h-10 w-10 rounded-2xl bg-white/5" />
                <p className="text-base font-medium text-slate-100">
                  아직 대화를 시작하지 않았어요
                </p>
                <p>가볍게 인사하거나, 지금 떠오르는 생각을 적어보세요.</p>
              </div>
            </Card>
            <Card className="p-6 text-sm text-slate-300">
              <Badge variant="secondary" className="uppercase">
                상태 알림
              </Badge>
              <p className="mt-3 text-base font-medium text-slate-100">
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

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-3 p-6 text-sm text-slate-300">
              <Badge variant="secondary" className="uppercase">
                세션 종료
              </Badge>
              <p className="text-base font-medium text-slate-100">
                지금 대화를 마무리할까요?
              </p>
              <p>
                언제든 다시 이어갈 수 있어요. 원하실 때만 종료해 주세요.
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm">
                  종료하지 않기
                </Button>
                <Button variant="outline" size="sm">
                  종료하기
                </Button>
              </div>
            </Card>
            <Card className="space-y-3 p-6 text-sm text-slate-300">
              <Badge variant="secondary" className="uppercase">
                세션 삭제
              </Badge>
              <p className="text-base font-medium text-slate-100">
                이 기록을 삭제할까요?
              </p>
              <p>
                삭제는 선택 사항이에요. 필요할 때만 정리해도 괜찮아요.
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm">
                  나중에
                </Button>
                <Button variant="outline" size="sm">
                  삭제하기
                </Button>
              </div>
            </Card>
          </div>

          <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <Card className="space-y-4 p-6 text-sm text-slate-300">
              <Badge variant="secondary" className="uppercase">
                장기 기억
              </Badge>
              <h3 className="text-lg font-semibold text-slate-100">
                기억된 내용 살펴보기
              </h3>
              <p>
                로그인 사용자에게만 제공되는 기능이에요. 언제든 비활성화하거나
                삭제할 수 있어요.
              </p>
              <div className="grid gap-3">
                <Card className="border-white/10 bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-100">
                      톤 선호도
                    </p>
                    <Badge variant="secondary">활성</Badge>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    차분한 속도의 질문을 선호해요.
                  </p>
                </Card>
                <Card className="border-white/10 bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-100">
                      반복되는 주제
                    </p>
                    <Badge variant="secondary">비활성</Badge>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">
                    관계와 진로에 대한 고민이 자주 언급돼요.
                  </p>
                </Card>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" size="sm">
                  전체 비활성화
                </Button>
                <Button variant="outline" size="sm">
                  로그인하기
                </Button>
              </div>
            </Card>
            <Card className="space-y-4 p-6 text-sm text-slate-300">
              <Badge variant="secondary" className="uppercase">
                메모리 안내
              </Badge>
              <p className="text-base font-medium text-slate-100">
                자동으로 기록되는 기억
              </p>
              <p>
                장기 기억은 대화를 더 편안하게 이어가기 위한 요약이에요.
                필요하지 않다면 언제든 끌 수 있어요.
              </p>
              <Button variant="ghost" size="sm">
                내 메모리 관리
              </Button>
            </Card>
          </section>

          <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Card className="space-y-4 p-6 text-sm text-slate-300">
              <Badge variant="secondary" className="uppercase">
                안전 가이드
              </Badge>
              <h3 className="text-lg font-semibold text-slate-100">
                민감한 주제를 조심스럽게 다루고 있어요
              </h3>
              <p>
                지금은 보호 구간으로 전환되어 과금이 중단됩니다. 원하시면
                계속 대화를 이어갈 수 있어요.
              </p>
              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4">
                <p className="text-sm font-semibold text-slate-100">
                  천천히 숨을 고르고 이야기해 볼까요?
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  지금 느껴지는 감정을 아주 작은 단어로 적어도 괜찮아요.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="ghost" size="sm">
                  계속 대화하기
                </Button>
                <Button variant="outline" size="sm">
                  도움 옵션 보기
                </Button>
              </div>
              <p className="text-xs text-slate-400">
                이 안내는 안전한 대화를 위해 제공되며, 선택은 언제나
                사용자에게 있어요.
              </p>
            </Card>
            <Card className="space-y-4 p-6 text-sm text-slate-300">
              <Badge variant="secondary" className="uppercase">
                멘토 제안
              </Badge>
              <p className="text-base font-medium text-slate-100">
                필요하다면 사람과 연결할 수도 있어요
              </p>
              <p>
                멘토는 상담이나 치료가 아닌, 대화를 이어받는 지원 파트너예요.
              </p>
              <Button variant="outline" size="sm">
                멘토 연결 알아보기
              </Button>
            </Card>
          </section>

          <section className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-4 p-6 text-sm text-slate-300">
              <Badge variant="secondary" className="uppercase">
                멘토 연결
              </Badge>
              <p className="text-base font-medium text-slate-100">
                연결 요청 남기기
              </p>
              <p>
                간단한 요청을 남겨도 되고, 비워둬도 괜찮아요.
              </p>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-400">
                요청 메시지 입력 영역
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm">
                  나중에
                </Button>
                <Button variant="outline" size="sm">
                  요청 보내기
                </Button>
              </div>
            </Card>
            <Card className="space-y-4 p-6 text-sm text-slate-300">
              <Badge variant="secondary" className="uppercase">
                연결 상태
              </Badge>
              <p className="text-base font-medium text-slate-100">
                요청을 확인 중이에요
              </p>
              <p>
                준비가 되면 차분히 알려드릴게요. 기다림이 부담스럽지 않도록
                안내해요.
              </p>
              <Button variant="ghost" size="sm">
                요청 관리
              </Button>
            </Card>
          </section>
        </section>
      </main>
    </div>
  );
}
