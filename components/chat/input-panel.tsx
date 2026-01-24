"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { uiLabels } from "@/lib/text";

interface InputPanelProps {
  onSend: (message: string) => Promise<void>;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function InputPanel({
  onSend,
  disabled = false,
  placeholder = uiLabels.input.placeholderDefault,
  className,
}: InputPanelProps) {
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isBlocked = disabled || isSending;

  // 텍스트 영역 자동 높이 조절
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [message]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || isSending || disabled) return;

    const messageToSend = message.trim();
    setMessage("");
    setIsSending(true);

    try {
      await onSend(messageToSend);
    } catch (error) {
      console.error("Failed to send message:", error);
      // 에러 발생 시 메시지 복원
      setMessage(messageToSend);
    } finally {
      setIsSending(false);
      // 포커스 복원
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "flex items-end gap-2 border-t border-white/5 bg-slate-900/60 p-4",
        className
      )}
      aria-label={uiLabels.input.formLabel}
    >
      <Textarea
        ref={textareaRef}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className="min-h-[44px] max-h-[200px] resize-none bg-slate-800/60 text-slate-100 placeholder:text-slate-400 focus-visible:ring-1 focus-visible:ring-white/20"
        aria-label={uiLabels.input.textareaLabel}
        aria-busy={isSending}
        aria-disabled={isBlocked}
      />
      <Button
        type="submit"
        disabled={!message.trim() || isBlocked}
        size="icon"
        className="h-11 w-11 shrink-0 bg-indigo-900/40 text-slate-100 hover:bg-indigo-800/50 disabled:opacity-50 disabled:cursor-not-allowed"
        aria-label={uiLabels.input.sendLabel}
      >
        {isSending ? (
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="h-5 w-5" aria-hidden="true" />
        )}
      </Button>
    </form>
  );
}
