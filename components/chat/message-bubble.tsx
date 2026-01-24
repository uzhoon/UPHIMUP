"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { guardrailTexts, uiLabels } from "@/lib/text";

interface MessageBubbleProps {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp?: Date | string;
  showTimestamp?: boolean;
  className?: string;
}

export function MessageBubble({
  role,
  content,
  timestamp,
  showTimestamp = true,
  className,
}: MessageBubbleProps) {
  const isUser = role === "user";
  const isSystem = role === "system";
  const isSafetyGuide =
    isSystem &&
    (content.startsWith(guardrailTexts.header.normal) ||
      content.startsWith(guardrailTexts.header.high));
  const isHighGuide = isSystem && content.startsWith(guardrailTexts.header.high);
  const [isGuideOpen, setIsGuideOpen] = useState(true);

  // 타임스탬프 포맷팅
  const formatTimestamp = (ts: Date | string | undefined) => {
    if (!ts) return null;
    const date = typeof ts === "string" ? new Date(ts) : ts;
    return date.toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const timeStr = formatTimestamp(timestamp);

  if (isSystem) {
    if (isSafetyGuide && isGuideOpen) {
      const guideLines = content
        .split("\n")
        .slice(1)
        .filter((line) => line.trim().length > 0);

      return (
        <div className={cn("flex w-full justify-center py-3", className)}>
          <div
            className={cn(
              "w-full max-w-xl rounded-2xl border px-4 py-4 text-slate-100 shadow-xl shadow-black/30",
              isHighGuide
                ? "border-rose-200/30 bg-rose-950/30"
                : "border-amber-200/20 bg-amber-950/20"
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className={cn(
                    "text-xs font-semibold",
                    isHighGuide ? "text-rose-200" : "text-amber-200"
                  )}
                >
                  {guardrailTexts.badge}
                </p>
                <p className="mt-1 text-sm text-slate-100">
                  {guardrailTexts.title}
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  {guardrailTexts.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsGuideOpen(false)}
                className="text-xs text-slate-400 hover:text-slate-200"
                aria-label={guardrailTexts.closeLabel}
              >
                {guardrailTexts.closeLabel}
              </button>
            </div>

            <div className="mt-3 space-y-2 text-sm text-slate-200">
              {guideLines.map((line, index) => (
                <p key={`${line}-${index}`} className="leading-relaxed">
                  {line}
                </p>
              ))}
            </div>

            <div
              className={cn(
                "mt-4 rounded-xl px-3 py-2 text-xs",
                isHighGuide
                  ? "bg-rose-900/20 text-rose-100/80"
                  : "bg-amber-900/20 text-amber-100/80"
              )}
            >
              {guardrailTexts.note}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={guardrailTexts.helpLinks.lifeline.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-amber-200/30 px-3 py-1 text-xs text-amber-100 hover:border-amber-200/60"
              >
                {guardrailTexts.helpLinks.lifeline.label}
              </a>
              <a
                href={guardrailTexts.helpLinks.police.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-200 hover:border-white/30"
              >
                {guardrailTexts.helpLinks.police.label}
              </a>
              <button
                type="button"
                onClick={() => setIsGuideOpen(false)}
                className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-200 hover:border-white/30"
              >
                {guardrailTexts.continueLabel}
              </button>
            </div>

            <p className="mt-3 text-[11px] text-slate-400">
              {guardrailTexts.footer}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div
        className={cn(
          "flex justify-center py-2",
          className
        )}
        role="status"
        aria-label={uiLabels.chat.systemMessageAria}
      >
        <p className="text-xs text-slate-400 italic">{content}</p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex w-full",
        isUser ? "justify-end" : "justify-start",
        className
      )}
      role={isUser ? "log" : "log"}
      aria-label={isUser ? uiLabels.chat.userMessageAria : uiLabels.chat.aiMessageAria}
    >
      <div
        className={cn(
          "max-w-[80%] rounded-2xl px-4 py-3 shadow-xl shadow-black/30",
          isUser
            ? "bg-slate-700/60 text-slate-100"
            : "bg-indigo-900/40 text-slate-100",
          "break-words"
        )}
      >
        <p className="text-sm leading-relaxed text-slate-100">{content}</p>
        {showTimestamp && timeStr && (
          <p className="mt-1 text-xs text-slate-400" aria-label={`시간: ${timeStr}`}>
            {timeStr}
          </p>
        )}
      </div>
    </div>
  );
}
