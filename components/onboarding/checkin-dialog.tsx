"use client";

import { useState } from "react";
import { onboardingTexts } from "@/lib/text/onboarding";
import { saveUserState } from "@/server/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface CheckinDialogProps {
  previousMood?: string;
  onComplete: () => void;
}

export function CheckinDialog({ previousMood, onComplete }: CheckinDialogProps) {
  const [mood, setMood] = useState<string | null>(null);
  const [intent, setIntent] = useState<string | null>(null);
  const [faithOpenness, setFaithOpenness] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const texts = onboardingTexts.checkin;

  const handleSave = async (skipped = false) => {
    setIsSubmitting(true);
    try {
      await saveUserState({
        moodState: skipped ? undefined : mood || undefined,
        conversationIntent: intent || undefined,
        faithOpenness: faithOpenness || undefined,
      });
      onComplete();
    } catch (err) {
      console.error(err);
      // Even if error, close dialog to not block user?
      onComplete();
    } finally {
      setIsSubmitting(false);
    }
  };

  const moods = [
    { key: "happy", label: texts.mood.happy, icon: "😊" },
    { key: "neutral", label: texts.mood.neutral, icon: "😐" },
    { key: "tired", label: texts.mood.tired, icon: "😫" },
    { key: "sad", label: texts.mood.sad, icon: "😢" },
    { key: "anxious", label: texts.mood.anxious, icon: "😰" },
    { key: "angry", label: texts.mood.angry, icon: "😡" },
  ];

  // Conditional Logic: Show Intent/Faith questions based on Mood?
  // PRD US-ONB-004: "mood_state가 '지침/걱정/무거움/잘 모르겠어요'일 때 노출."
  // My moods: tired, sad, anxious, angry -> show intent?
  const showIntent = mood && ["tired", "sad", "anxious", "angry"].includes(mood);
  
  // PRD US-ONB-005: "interests_static에 '신앙과 하나님' 선택 시 노출" -> This requires Profile context.
  // Or "intent가 '기도/묵상'일 때만 노출."
  // Let's implement simpler logic for now or skip Faith for MVP unless specific intent selected.
  const showFaith = intent === "prayer" || intent === "comfort"; 

  const isReadyToSubmit = !!mood; // Can submit if Mood is selected.

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <Card className="w-full max-w-md bg-zinc-900 text-white border-zinc-800">
        <CardHeader>
          <CardTitle className="text-xl text-center">
            {texts.title}
          </CardTitle>
          {previousMood && (
            <CardDescription className="text-center text-zinc-400">
              {texts.subtitle.replace("{prevMood}", previousMood)}
            </CardDescription>
          )}
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="grid grid-cols-3 gap-2">
            {moods.map((m) => (
              <button
                key={m.key}
                onClick={() => setMood(m.key)}
                className={cn(
                  "flex flex-col items-center justify-center p-3 rounded-lg border transition-all",
                  mood === m.key
                    ? "bg-white/10 border-white/50 text-white"
                    : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700"
                )}
              >
                <span className="text-2xl mb-1">{m.icon}</span>
                <span className="text-xs">{m.label}</span>
              </button>
            ))}
          </div>

          {showIntent && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
              <p className="text-sm font-medium text-zinc-300">{texts.questions.intent}</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(texts.options.intent).map(([key, label]) => (
                  <Badge
                    key={key}
                    variant={intent === key ? "default" : "outline"}
                    className="cursor-pointer px-3 py-1.5"
                    onClick={() => setIntent(key)}
                  >
                    {label}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {showFaith && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2">
              <p className="text-sm font-medium text-zinc-300">{texts.questions.faith}</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(texts.options.faith).map(([key, label]) => (
                  <Badge
                    key={key}
                    variant={faithOpenness === key ? "default" : "outline"}
                    className="cursor-pointer px-3 py-1.5"
                    onClick={() => setFaithOpenness(key)}
                  >
                    {label}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-zinc-500">{texts.notice.faith}</p>
            </div>
          )}
          
          <div className="text-center">
             <p className="text-xs text-zinc-600">{texts.notice.sensitive}</p>
          </div>
        </CardContent>

        <CardFooter className="flex justify-between gap-3">
            <Button 
                variant="ghost" 
                className="flex-1 text-zinc-400 hover:text-white"
                onClick={() => handleSave(true)}
                disabled={isSubmitting}
            >
                {texts.skipButton}
            </Button>
            <Button 
                className="flex-1 bg-white text-black hover:bg-zinc-200"
                onClick={() => handleSave(false)}
                disabled={!isReadyToSubmit || isSubmitting}
            >
                {isSubmitting ? "저장 중..." : "완료"}
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
