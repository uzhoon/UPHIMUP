"use client";

import Image from "next/image";
import { Suspense, lazy, useEffect, useState, useRef, use } from "react";
import { useSearchParams, useRouter } from "next/navigation";
// import { X } from "lucide-react"; // Removed X as it was only used in the temp modal

import { Button } from "@/components/ui/button";
import { MessageBubble } from "@/components/chat/message-bubble";
import { InputPanel } from "@/components/chat/input-panel";
import { OfflineConnectionCard } from "@/components/chat/offline-connection-card";
import { MentorRecommendationModal } from "@/components/mentor/mentor-recommendation-modal"; // Added
import { cn } from "@/lib/utils";
import {
  defaultLoadingMessages,
  personaLoadingMessages,
} from "@/lib/text/persona/loading";
import { systemErrorMessages } from "@/lib/text/system/errors";
import { systemNotices } from "@/lib/text/system/notices";
import { uiLabels } from "@/lib/text/ui/labels";
import { uiStatusMessages } from "@/lib/text/ui/status";
import {
  getPersona,
  getRandomWelcomeMessage,
  type PersonaId,
} from "@/lib/ai/personas";
import {
  createSession,
  sendMessage,
  getSessionMessages,
  resumeSession,
  endSession,
  sendAnonymousMessage,
} from "@/server/actions/chat";

const SessionListPanel = lazy(
  () => import("@/components/session/session-list-panel")
);

type ChatPageProps = {
  params: Promise<{
    persona?: string;
  }>;
};

export default function ChatPage({ params }: ChatPageProps) {
  const resolvedParams = use(params);
  const searchParams = useSearchParams();
  const router = useRouter();
  const personaParam = (resolvedParams?.persona ?? "mom") as PersonaId;
  const isAnonymous = searchParams.get("anon") === "1";

  const [activePersonaId, setActivePersonaId] =
    useState<PersonaId>(personaParam);
  const persona = getPersona(activePersonaId);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<
    Array<{ id: string; role: "user" | "assistant" | "system"; content: string; createdAt: Date }>
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendingMessage, setSendingMessage] = useState<string | null>(null);
  const [useInitialSending, setUseInitialSending] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeSessionProtected, setActiveSessionProtected] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [authNotice, setAuthNotice] = useState(false);
  const [activeAiLabel, setActiveAiLabel] = useState<string | null>(null);
  const [isMentorModalOpen, setIsMentorModalOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatLabels = uiLabels.chat as {
    openSessionList: string;
    openSessionListAria: string;
    endChat: string;
    endChatAria: string;
    endChatConfirmAria: string;
    mentorChat: string;
    mentorChatAria: string;
    close: string;
    cancel: string;
    chatStatus: string;
    protectedBadge: string;
    loadingAria: string;
    systemMessageAria: string;
    userMessageAria: string;
    aiMessageAria: string;
  };

  const toDate = (value: Date | string) =>
    value instanceof Date ? value : new Date(value);

  const handleAuthError = (error: unknown) => {
    if (
      error instanceof Error &&
      error.message.includes(systemErrorMessages.userNotAuthenticated)
    ) {
      setAuthNotice(true);
      const query = searchParams.toString();
      const targetPersona = activePersonaId ?? personaParam;
      if (searchParams.get("anon") !== "1") {
        router.replace(`/chat/${targetPersona}?anon=1`);
        return true;
      }
      const nextPath = query
        ? `/chat/${targetPersona}?${query}`
        : `/chat/${targetPersona}`;
      router.push(`/auth?next=${encodeURIComponent(nextPath)}`);
      return true;
    }
    return false;
  };

  const shouldShowTimestamp = (
    index: number,
    list: Array<{ createdAt: Date | string }>
  ) => {
    if (index === list.length - 1) return true;
    const current = toDate(list[index].createdAt);
    const next = toDate(list[index + 1].createdAt);
    const diffMinutes = (next.getTime() - current.getTime()) / (1000 * 60);
    return diffMinutes > 5;
  };

  const getLoadingMessage = (personaId: PersonaId, step: number) => {
    const normalizedStep = Math.min(Math.max(step, 0), 2);
    const messages =
      personaLoadingMessages[personaId]?.initial ??
      defaultLoadingMessages.initial;
    return messages[normalizedStep];
  };

  const getRandomFollowUpMessage = (personaId: PersonaId) => {
    const followUps =
      personaLoadingMessages[personaId]?.followUp ??
      defaultLoadingMessages.followUp;
    return followUps[Math.floor(Math.random() * followUps.length)];
  };

  const LoadingBubble = ({ message }: { message: string }) => (
    <div
      className={cn("flex w-full justify-start")}
      role="status"
      aria-live="polite"
      aria-label={chatLabels.loadingAria}
    >
      <div className="max-w-[80%] rounded-2xl bg-indigo-900/40 px-4 py-3 shadow-xl shadow-black/30">
        <div className="flex items-center gap-2">
          <div className="flex gap-1" aria-hidden="true">
            <span
              className="h-2 w-2 animate-[pulse_1.4s_ease-in-out_infinite] rounded-full bg-slate-300"
              style={{ animationDelay: "0s" }}
            />
            <span
              className="h-2 w-2 animate-[pulse_1.4s_ease-in-out_infinite] rounded-full bg-slate-300"
              style={{ animationDelay: "0.2s" }}
            />
            <span
              className="h-2 w-2 animate-[pulse_1.4s_ease-in-out_infinite] rounded-full bg-slate-300"
              style={{ animationDelay: "0.4s" }}
            />
          </div>
          <p className="text-sm text-slate-300">{message}</p>
        </div>
      </div>
    </div>
  );

  const loadSession = async (
    sessionId: string,
    showResumeMessage: boolean
  ) => {
    setCurrentSessionId(sessionId);
    const resumedSession = await resumeSession(sessionId);
    const resumedPersona = resumedSession.personaId as PersonaId;
    setActivePersonaId(resumedPersona);
    if (resumedPersona !== personaParam) {
      const query = searchParams.toString();
      router.replace(query ? `/chat/${resumedPersona}?${query}` : `/chat/${resumedPersona}`);
    }
    setActiveSessionProtected(!!resumedSession.isProtected);
    const sessionMessages = await getSessionMessages(sessionId);
    const baseMessages = sessionMessages.map((msg) => ({
      id: msg.id,
      role: msg.role as "user" | "assistant" | "system",
      content: msg.content,
      createdAt:
        msg.createdAt instanceof Date ? msg.createdAt : new Date(msg.createdAt),
    }));

    if (showResumeMessage && baseMessages.length > 0) {
      const lastMessageTime = toDate(
        baseMessages[baseMessages.length - 1].createdAt
      );
      const diffMinutes =
        (Date.now() - lastMessageTime.getTime()) / (1000 * 60);
      if (diffMinutes >= 5) {
        baseMessages.push({
          id: `resume-${Date.now()}`,
          role: "system",
          content: systemNotices.resumeHint,
          createdAt: new Date(),
        });
      }
    }

    setMessages(baseMessages);
  };

  // 메시지 목록 스크롤
  useEffect(() => {
    setActivePersonaId(personaParam);
  }, [personaParam]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!isLoading && !isSending) {
      setLoadingStep(0);
      return;
    }
    setLoadingStep(0);
    const timers = [
      setTimeout(() => setLoadingStep(1), 1200),
      setTimeout(() => setLoadingStep(2), 2600),
    ];
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [isLoading, isSending, activePersonaId]);

  useEffect(() => {
    if (isSending && !useInitialSending) {
      setSendingMessage((prev) =>
        prev ?? getRandomFollowUpMessage(activePersonaId)
      );
    }
  }, [isSending, useInitialSending, activePersonaId]);

  // 세션 초기화
  useEffect(() => {
    async function initSession() {
      try {
        setIsLoading(true);
        if (isAnonymous) {
          setCurrentSessionId("anonymous");
          setActivePersonaId(personaParam);
          setMessages([
            {
              id: `welcome-${Date.now()}`,
              role: "assistant",
              content: getRandomWelcomeMessage(persona),
              createdAt: new Date(),
            },
          ]);
          return;
        }
        const resumeSessionId = sessionStorage.getItem("resumeSessionId");
        if (resumeSessionId) {
          sessionStorage.removeItem("resumeSessionId");
          // 저장된 세션으로 대화 재개
          await loadSession(resumeSessionId, true);
          setIsLoading(false);
          return;
        }
        const session = await createSession(personaParam);
        setCurrentSessionId(session.id);
        setActiveSessionProtected(!!session.isProtected);
        const sessionMessages = await getSessionMessages(session.id);
        setMessages(
          sessionMessages.map((msg) => ({
            id: msg.id,
            role: msg.role as "user" | "assistant" | "system",
            content: msg.content,
            createdAt:
              msg.createdAt instanceof Date ? msg.createdAt : new Date(msg.createdAt),
          }))
        );
        setIsLoading(false);
      } catch (error) {
        if (!handleAuthError(error)) {
          console.error("Failed to initialize session:", error);
        }
      } finally {
        setIsLoading(false);
      }
    }

    initSession();
  }, [personaParam, isAnonymous]);

  const handleSendMessage = async (content: string) => {
    if (!currentSessionId) return;

    const hasPriorUserMessage = messages.some((msg) => msg.role === "user");
    setUseInitialSending(!hasPriorUserMessage);
    if (hasPriorUserMessage) {
      setSendingMessage(getRandomFollowUpMessage(activePersonaId));
    } else {
      setSendingMessage(null);
    }
    setIsSending(true);
    try {
      // 사용자 메시지 즉시 추가
      const userMessage = {
        id: `temp-${Date.now()}`,
        role: "user" as const,
        content,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, userMessage]);

      if (isAnonymous) {
        const { message, provider, model } = await sendAnonymousMessage(
          personaParam,
          [...messages, userMessage].map((msg) => ({
            role: msg.role,
            content: msg.content,
          }))
        );
        const aiMessage = {
          id: `temp-ai-${Date.now()}`,
          role: "assistant" as const,
          content: message,
          createdAt: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);
        if (provider && model) {
          setActiveAiLabel(`${provider}/${model}`);
        }
        return;
      }

      // AI 응답 받기
      const { message, provider, model, isProtected } = await sendMessage(
        currentSessionId,
        content
      );

      // AI 응답 추가
      const aiMessage = {
        id: `temp-ai-${Date.now()}`,
        role: "assistant" as const,
        content: message,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
      if (provider && model) {
        setActiveAiLabel(`${provider}/${model}`);
      }
      if (isProtected) {
        setActiveSessionProtected(true);
      }

      // 실제 메시지 다시 로드 (타임스탬프 정확히)
      const updatedMessages = await getSessionMessages(currentSessionId);
      setMessages(
        updatedMessages.map((msg) => ({
          id: msg.id,
          role: msg.role as "user" | "assistant" | "system",
          content: msg.content,
          createdAt:
            msg.createdAt instanceof Date
              ? msg.createdAt
              : new Date(msg.createdAt),
        }))
      );
    } catch (error) {
      if (!handleAuthError(error)) {
        console.error("Failed to send message:", error);
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleEndSession = async () => {
    if (!currentSessionId) return;
    try {
      await endSession(currentSessionId);
      router.push("/");
    } catch (error) {
      if (!handleAuthError(error)) {
        console.error("Failed to end session:", error);
      }
    }
  };

  const handleNewSession = async () => {
    setIsSidebarOpen(false);
    setIsLoading(true);
    try {
      if (isAnonymous) {
        setActivePersonaId(personaParam);
        setMessages([
          {
            id: `welcome-${Date.now()}`,
            role: "assistant",
            content: getRandomWelcomeMessage(persona),
            createdAt: new Date(),
          },
        ]);
        return;
      }
      const session = await createSession(personaParam);
      setActivePersonaId(personaParam);
      setActiveSessionProtected(!!session.isProtected);
      await loadSession(session.id, false);
    } catch (error) {
      if (!handleAuthError(error)) {
        console.error("Failed to create new session:", error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSession = async (sessionId: string) => {
    setIsSidebarOpen(false);
    setIsLoading(true);
    try {
      await loadSession(sessionId, false);
    } catch (error) {
      if (!handleAuthError(error)) {
        console.error("Failed to select session:", error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-slate-900 via-indigo-950 to-black text-slate-100">
      <main className="flex flex-1 flex-col">
        {authNotice && (
          <div className="border-b border-white/5 bg-amber-900/20 px-4 py-2 text-center text-xs text-amber-100">
            {systemNotices.authRequired}
          </div>
        )}
        {/* 헤더 */}
        <header className="sticky top-0 z-10 border-b border-white/5 bg-slate-900/60 backdrop-blur-sm px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 overflow-hidden rounded-xl">
                <Image
                  src={persona.icon}
                  alt={`${persona.name} 아이콘`}
                  width={32}
                  height={32}
                  className="h-full w-full object-cover opacity-90"
                />
              </div>
              <div>
                <p className="text-xs text-slate-400">{persona.name}</p>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-slate-100">
                    {chatLabels.chatStatus}
                  </p>
                  {activeSessionProtected && (
                    <span className="rounded-full bg-amber-200/20 px-2 py-0.5 text-[10px] font-semibold text-amber-100">
                      {chatLabels.protectedBadge}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="lg:hidden"
                aria-label={chatLabels.openSessionListAria}
              >
                {chatLabels.openSessionList}
              </Button>
              <Button
                onClick={() => setIsMentorModalOpen(true)}
                variant="ghost"
                size="sm"
                aria-label={chatLabels.mentorChatAria}
              >
                {chatLabels.mentorChat}
              </Button>
            </div>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 gap-6">
          {/* 사이드바 오버레이 (모바일) */}
          {isSidebarOpen && (
            <div
              className="fixed inset-0 z-20 bg-black/60 lg:hidden"
              onClick={() => setIsSidebarOpen(false)}
            />
          )}
          <aside
            className={`fixed inset-y-0 left-0 z-30 w-72 transform bg-slate-900/95 p-4 transition duration-300 motion-reduce:transition-none lg:hidden ${
              isSidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
            aria-hidden={!isSidebarOpen}
          >
            <Suspense
              fallback={
                <div className="text-xs text-slate-400">
                  {uiStatusMessages.sessions.loading}
                </div>
              }
            >
              <SessionListPanel
                personaId={activePersonaId}
                currentSessionId={currentSessionId}
                isAnonymous={isAnonymous}
                onSelectSession={handleSelectSession}
                onNewSession={handleNewSession}
              />
            </Suspense>
          </aside>

          {/* 사이드바 (데스크톱) */}
          <aside className="hidden w-64 border-r border-white/5 bg-slate-900/40 p-4 lg:block">
            <Suspense
              fallback={
                <div className="text-xs text-slate-400">
                  {uiStatusMessages.sessions.loading}
                </div>
              }
            >
              <SessionListPanel
                personaId={activePersonaId}
                currentSessionId={currentSessionId}
                isAnonymous={isAnonymous}
                onSelectSession={handleSelectSession}
                onNewSession={handleNewSession}
              />
            </Suspense>
          </aside>

          {/* 메인 채팅 영역 */}
          <div className="relative flex flex-1 flex-col">
            {isLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <LoadingBubble message={getLoadingMessage(activePersonaId, loadingStep)} />
              </div>
            ) : (
              <>
                {/* 메시지 목록 */}
                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-6 sm:px-6">
                  {messages.map((message, index) => (
                    <MessageBubble
                      key={message.id}
                      role={message.role}
                      content={message.content}
                      timestamp={message.createdAt}
                      showTimestamp={
                        message.role === "system"
                          ? false
                          : shouldShowTimestamp(index, messages)
                      }
                    />
                  ))}
                  {activeSessionProtected && (
                    <OfflineConnectionCard />
                  )}
                  {isSending && (
                    <LoadingBubble
                      message={
                        useInitialSending
                          ? getLoadingMessage(activePersonaId, loadingStep)
                          : sendingMessage ??
                            getRandomFollowUpMessage(activePersonaId)
                      }
                    />
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* 입력 패널 */}
                <InputPanel
                  onSend={handleSendMessage}
                  disabled={isSending || !currentSessionId}
                  placeholder={uiLabels.input.placeholderChat}
                />
                {activeAiLabel && (
                  <div className="pointer-events-none absolute bottom-3 right-4 text-[10px] text-slate-400/70">
                    {activeAiLabel}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {/* 멘토 매칭 모달 */}
      {currentSessionId && (
        <MentorRecommendationModal
          isOpen={isMentorModalOpen}
          onOpenChange={(open) => {
            setIsMentorModalOpen(open);
            if (open && typeof window !== "undefined") {
              window.sessionStorage.setItem(
                "mentorReturnPath",
                `${window.location.pathname}${window.location.search}`
              );
            }
          }}
          conversationId={currentSessionId}
          messages={messages.map(m => ({ role: m.role, content: m.content }))}
        />
      )}
    </div>
  );
}
