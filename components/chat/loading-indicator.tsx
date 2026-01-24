"use client";

import { type ReactNode } from "react";

import { cn } from "@/lib/utils";
import { uiStatusMessages } from "@/lib/text";

export interface LoadingIndicatorProps {
  className?: string;
  message?: string;
  children?: ReactNode;
}

export function LoadingIndicator({
  className,
  message,
  children,
}: LoadingIndicatorProps) {
  const label = children ?? message ?? uiStatusMessages.loading.default;
  return (
    <div
      className={cn(
        "flex w-full justify-start",
        className
      )}
      role="status"
      aria-live="polite"
      aria-label="AI가 응답을 준비하고 있습니다"
    >
      <div className="max-w-[80%] rounded-2xl bg-indigo-900/40 px-4 py-3 shadow-xl shadow-black/30">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <span
              className="h-2 w-2 animate-[pulse_1.4s_ease-in-out_infinite] rounded-full bg-slate-300"
              style={{ animationDelay: "0s" }}
              aria-hidden="true"
            />
            <span
              className="h-2 w-2 animate-[pulse_1.4s_ease-in-out_infinite] rounded-full bg-slate-300"
              style={{ animationDelay: "0.2s" }}
              aria-hidden="true"
            />
            <span
              className="h-2 w-2 animate-[pulse_1.4s_ease-in-out_infinite] rounded-full bg-slate-300"
              style={{ animationDelay: "0.4s" }}
              aria-hidden="true"
            />
          </div>
          <p className="text-sm text-slate-300">{label}</p>
        </div>
      </div>
    </div>
  );
}
