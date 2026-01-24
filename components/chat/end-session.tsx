"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { X } from "lucide-react";
import { uiLabels, uiStatusMessages } from "@/lib/text";

interface EndSessionProps {
  onEnd: () => Promise<void>;
  className?: string;
}

export function EndSession({ onEnd, className }: EndSessionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEnding, setIsEnding] = useState(false);

  const handleEnd = async () => {
    setIsEnding(true);
    try {
      await onEnd();
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to end session:", error);
    } finally {
      setIsEnding(false);
    }
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        variant="ghost"
        size="sm"
        className={className}
        aria-label={uiLabels.chat.endChatAria}
      >
        {uiLabels.chat.endChat}
      </Button>
    );
  }

  return (
    <Card className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card className="w-full max-w-md space-y-4 bg-slate-900/90 p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-100">
            {uiStatusMessages.endSession.title}
          </h2>
          <Button
            onClick={() => setIsOpen(false)}
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            aria-label={uiLabels.chat.close}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
        <p className="text-sm leading-relaxed text-slate-300">
          {uiStatusMessages.endSession.description}
        </p>
        <div className="flex gap-2">
          <Button
            onClick={() => setIsOpen(false)}
            variant="outline"
            className="flex-1"
            disabled={isEnding}
          >
            {uiLabels.chat.cancel}
          </Button>
          <Button
            onClick={handleEnd}
            variant="default"
            className="flex-1 bg-slate-700/60 text-slate-100 hover:bg-slate-600/60"
            disabled={isEnding}
            aria-label={uiLabels.chat.endChatConfirmAria}
          >
            {isEnding ? uiStatusMessages.endSession.ending : uiStatusMessages.endSession.confirm}
          </Button>
        </div>
      </Card>
    </Card>
  );
}
