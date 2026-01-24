"use client";

import Image from "next/image";
import { useEffect, useState, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MessageBubble } from "@/components/chat/message-bubble";
import { InputPanel } from "@/components/chat/input-panel";
import { LoadingIndicator } from "@/components/chat/loading-indicator";
import { EndSession } from "@/components/chat/end-session";
import { getPersona, type PersonaId } from "@/lib/ai/personas";
import {
  createSession,
  sendMessage,
  getSessionMessages,
  resumeSession,
  endSession,
  getUserSessions,
} from "@/server/actions/chat";

export default function ChatPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const personaParam = (searchParams.get("persona") ?? "mom") as PersonaId;
  const isResume = searchParams.get("resume") === "1";

  const persona = getPersona(personaParam);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<
    Array<{ id: string; role: "user" | "assistant" | "system"; content: string; createdAt: Date }>
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 메시지 목록 스크롤
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 세션 초기화
  useEffect(() => {
    async function initSession() {
      try {
        setIsLoading(true);
        if (isResume) {
          // 기존 세션 재개
          const userSessions = await getUserSessions();
          if (userSessions.length > 0) {
            const latestSession = userSessions[0];
            setCurrentSessionId(latestSession.id);
            await resumeSession(latestSession.id);
            const sessionMessages = await getSessionMessages(latestSession.id);
            setMessages(
              sessionMessages.map((msg) => ({
                id: msg.id,
                role: msg.role as "user" | "assistant" | "system",
                content: msg.content,
                createdAt: msg.createdAt,
              }))
            );
          } else {
            // 세션이 없으면 새로 생성
            const session = await createSession(personaParam);
            setCurrentSessionId(session.id);
            const sessionMessages = await getSessionMessages(session.id);
            setMessages(
              sessionMessages.map((msg) => ({
                id: msg.id,
                role: msg.role as "user" | "assistant" | "system",
                content: msg.content,
                createdAt: msg.createdAt,
              }))
            );
          }
        } else {
          // 새 세션 생성
          const session = await createSession(personaParam);
          setCurrentSessionId(session.id);
          const sessionMessages = await getSessionMessages(session.id);
          setMessages(
            sessionMessages.map((msg) => ({
              id: msg.id,
              role: msg.role as "user" | "assistant" | "system",
              content: msg.content,
              createdAt: msg.createdAt,
            }))
          );
        }
      } catch (error) {
        console.error("Failed to initialize session:", error);
      } finally {
        setIsLoading(false);
      }
    }

    initSession();
  }, [personaParam, isResume]);

  const handleSendMessage = async (content: string) => {
    if (!currentSessionId) return;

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

      // AI 응답 받기
      const { message } = await sendMessage(currentSessionId, content);

      // AI 응답 추가
      const aiMessage = {
        id: `temp-ai-${Date.now()}`,
        role: "assistant" as const,
        content: message,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);

      // 실제 메시지 다시 로드 (타임스탬프 정확히)
      const updatedMessages = await getSessionMessages(currentSessionId);
      setMessages(
        updatedMessages.map((msg) => ({
          id: msg.id,
          role: msg.role as "user" | "assistant" | "system",
          content: msg.content,
          createdAt: msg.createdAt,
        }))
      );
    } catch (error) {
      console.error("Failed to send message:", error);
    } finally {
      setIsSending(false);
    }
  };

  const handleEndSession = async () => {
    if (!currentSessionId) return;
    await endSession(currentSessionId);
    router.push("/");
  };

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-slate-900 via-indigo-950 to-black text-slate-100">
      <main className="flex flex-1 flex-col">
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
                <p className="text-sm font-medium text-slate-100">대화 중</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="lg:hidden"
                aria-label="세션 목록 열기"
              >
                목록
              </Button>
              <EndSession onEnd={handleEndSession} />
            </div>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-6xl flex-1 gap-6">
          {/* 사이드바 (데스크톱) */}
          <aside className="hidden w-64 border-r border-white/5 bg-slate-900/40 p-4 lg:block">
            <div className="space-y-4">
              <Link href="/">
                <Button variant="ghost" size="sm" className="w-full">
                  새 대화 시작
                </Button>
              </Link>
              <div className="text-xs text-slate-400">세션 목록 (추가 예정)</div>
            </div>
          </aside>

          {/* 메인 채팅 영역 */}
          <div className="flex flex-1 flex-col">
            {isLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <LoadingIndicator />
              </div>
            ) : (
              <>
                {/* 메시지 목록 */}
                <div className="flex-1 space-y-4 overflow-y-auto px-4 py-6 sm:px-6">
                  {messages.map((message) => (
                    <MessageBubble
                      key={message.id}
                      role={message.role}
                      content={message.content}
                      timestamp={message.createdAt}
                    />
                  ))}
                  {isSending && <LoadingIndicator />}
                  <div ref={messagesEndRef} />
                </div>

                {/* 입력 패널 */}
                <InputPanel
                  onSend={handleSendMessage}
                  disabled={isSending || !currentSessionId}
                  placeholder="지금 느끼는 감정을 편하게 적어주세요."
                />
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
