"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { uiEmptyMessages, uiLabels } from "@/lib/text";
import { getPersona, type PersonaId } from "@/lib/ai/personas";
import { getUserPersonaSummaries } from "@/server/actions/chat";

type PersonaSummary = {
  id: string;
  personaId: PersonaId;
  summary?: string | null;
  keywords?: string[] | null;
  lastMessageAt: Date | string;
  sourceSessionId?: string | null;
};

type SessionListPanelProps = {
  personaId: PersonaId;
  currentSessionId: string | null;
  isAnonymous: boolean;
  onSelectSession: (sessionId: string) => void;
  onNewSession: () => void;
};

const toDate = (value: Date | string) =>
  value instanceof Date ? value : new Date(value);

const formatTime = (value: Date | string) => {
  const date = toDate(value);
  return date.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function SessionListPanel({
  personaId,
  currentSessionId,
  isAnonymous,
  onSelectSession,
  onNewSession,
}: SessionListPanelProps) {
  const [summaries, setSummaries] = useState<PersonaSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isAnonymous) {
      setIsLoading(false);
      setSummaries([]);
      return;
    }
    let isMounted = true;

    async function loadInitial() {
      try {
        setIsLoading(true);
        const data = await getUserPersonaSummaries();
        if (!isMounted) return;
        setSummaries(data);
      } catch (error) {
        console.error("Failed to load persona summaries:", error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadInitial();
    return () => {
      isMounted = false;
    };
  }, [personaId, isAnonymous]);

  if (isAnonymous) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={onNewSession}
          className="w-full rounded-xl border border-dashed border-white/20 px-3 py-3 text-left text-sm text-slate-200 transition hover:border-white/40 hover:bg-slate-900/40"
        >
          {uiLabels.session.newChat}
        </button>
        <div className="text-xs text-slate-400">
          {uiEmptyMessages.sessions.anonymousNotice}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onNewSession}
        className="w-full rounded-xl border border-dashed border-white/20 px-3 py-3 text-left text-sm text-slate-200 transition hover:border-white/40 hover:bg-slate-900/40"
      >
        {uiLabels.session.newChat}
      </button>

      {isLoading && summaries.length === 0 ? (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">최근 대화를 준비하고 있어요</p>
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={`skeleton-${index}`}
              className="rounded-3xl border border-white/5 bg-slate-900/40 px-4 py-4 bg-[length:1000px_100%] animate-shimmer"
              style={{
                backgroundImage:
                  "linear-gradient(90deg, rgba(15,23,42,0.4) 0%, rgba(15,23,42,0.55) 50%, rgba(15,23,42,0.4) 100%)",
                animationDelay: `${index * 40}ms`,
              }}
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-white/10" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="h-3 w-20 rounded bg-white/10" />
                    <div className="h-3 w-10 rounded bg-white/10" />
                  </div>
                  <div className="flex gap-2">
                    <div className="h-5 w-12 rounded-full bg-white/10" />
                    <div className="h-5 w-16 rounded-full bg-white/10" />
                    <div className="h-5 w-10 rounded-full bg-white/10" />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {summaries.length === 0 && !isLoading ? (
        <div className="text-xs text-slate-400">
          {uiEmptyMessages.personaList.none}
        </div>
      ) : null}

      <div className="space-y-3">
        {summaries.map((summary) => {
          const persona = getPersona(summary.personaId);
          const lastTime = formatTime(summary.lastMessageAt);
          const cleanSummary = summary.summary?.trim();
          const displaySummary = cleanSummary
            ? cleanSummary.length > 20
              ? `${cleanSummary.slice(0, 20)}...`
              : cleanSummary
            : null;
          return (
            <button
              key={summary.id}
              type="button"
              onClick={() =>
                summary.sourceSessionId
                  ? onSelectSession(summary.sourceSessionId)
                  : onNewSession()
              }
              className="w-full text-left"
            >
              <Card
                className={`transition ${
                  summary.sourceSessionId === currentSessionId
                    ? "border-indigo-400/70 bg-slate-800/70"
                    : "hover:bg-slate-800/60"
                }`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 overflow-hidden rounded-xl">
                      <Image
                        src={persona.icon}
                        alt={`${persona.name} 아이콘`}
                        width={40}
                        height={40}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>{persona.name}</span>
                        <span>{lastTime}</span>
                      </div>
                      <p className="text-sm text-slate-200">
                        {displaySummary || uiEmptyMessages.personaList.summaryFallback}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </button>
          );
        })}
      </div>
    </div>
  );
}
