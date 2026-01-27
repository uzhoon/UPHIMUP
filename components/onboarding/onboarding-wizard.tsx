"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { onboardingTexts } from "@/lib/text/onboarding";
import { createUserProfile, generateNickname } from "@/server/actions/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface OnboardingWizardProps {
  onComplete: () => void;
}

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [nickname, setNickname] = useState("");
  const [ageBand, setAgeBand] = useState<string | undefined>(undefined);
  const [interests, setInterests] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const texts = onboardingTexts.wizard;

  const handleGenerateNickname = async () => {
    const generated = await generateNickname();
    setNickname(generated);
  };

  const handleNext = () => {
    if (!nickname.trim()) {
      setError(texts.error.nicknameRequired);
      return;
    }
    if (nickname.length < 2 || nickname.length > 10) {
      setError(texts.error.nicknameLength);
      return;
    }
    setError("");
    setStep(2);
  };

  const handleComplete = async () => {
    setIsSubmitting(true);
    try {
      await createUserProfile({
        nickname,
        ageBand,
        interestsStatic: interests,
      });
      onComplete();
    } catch (err) {
      console.error(err);
      setError("오류가 발생했습니다. 다시 시도해주세요.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleInterest = (interest: string) => {
    if (interests.includes(interest)) {
      setInterests(interests.filter((i) => i !== interest));
    } else {
      if (interests.length >= 3) return;
      setInterests([...interests, interest]);
    }
  };

  const ageBands = ["10대", "20대", "30대", "40대", "50대 이상"];
  const interestOptions = ["위로/공감", "조언/해결", "신앙/기도", "성장/자기개발", "관계/소통"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <Card className="w-full max-w-md bg-zinc-900 text-white border-zinc-800">
        <CardHeader>
          <CardTitle className="text-xl whitespace-pre-line text-center leading-relaxed">
            {texts.title}
          </CardTitle>
          <CardDescription className="text-center text-zinc-400">
            {step === 1 ? "1/2" : "2/2"}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>{texts.steps.nickname.label}</Label>
                <div className="flex gap-2">
                  <Input
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder={texts.steps.nickname.placeholder}
                    className="bg-zinc-800 border-zinc-700 text-white"
                  />
                  <Button 
                    variant="secondary" 
                    onClick={handleGenerateNickname}
                    type="button"
                  >
                    {texts.steps.nickname.autoGenButton}
                  </Button>
                </div>
                <p className="text-xs text-zinc-500">{texts.steps.nickname.helper}</p>
                {error && <p className="text-xs text-red-400">{error}</p>}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-3">
                <Label>{texts.steps.optional.ageLabel}</Label>
                <div className="flex flex-wrap gap-2">
                  {ageBands.map((band) => (
                    <Badge
                      key={band}
                      variant={ageBand === band ? "default" : "outline"}
                      className="cursor-pointer px-3 py-1.5"
                      onClick={() => setAgeBand(band === ageBand ? undefined : band)}
                    >
                      {band}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <Label>{texts.steps.optional.interestsLabel}</Label>
                <div className="flex flex-wrap gap-2">
                  {interestOptions.map((interest) => (
                    <Badge
                      key={interest}
                      variant={interests.includes(interest) ? "default" : "outline"}
                      className="cursor-pointer px-3 py-1.5"
                      onClick={() => toggleInterest(interest)}
                    >
                      {interest}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="flex justify-between pt-2">
          {step === 1 ? (
            <Button className="w-full" onClick={handleNext}>
              {texts.steps.nickname.nextButton}
            </Button>
          ) : (
            <div className="flex w-full gap-3">
              <Button 
                variant="ghost" 
                className="flex-1 text-zinc-400 hover:text-white"
                onClick={handleComplete}
                disabled={isSubmitting}
              >
                {texts.steps.optional.skipButton}
              </Button>
              <Button 
                className="flex-1 bg-white text-black hover:bg-zinc-200"
                onClick={handleComplete}
                disabled={isSubmitting}
              >
                {isSubmitting ? "저장 중..." : texts.steps.optional.startButton}
              </Button>
            </div>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
