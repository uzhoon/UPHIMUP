"use client";

// 오프라인 연계 카드: 사람 연결 타이밍에 메시지 초안을 제공한다.
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { offlineConnectionTexts } from "@/lib/text";

export function OfflineConnectionCard() {
  const [selected, setSelected] = useState<string>(offlineConnectionTexts.options[0]);
  const [copied, setCopied] = useState(false);

  const draft = offlineConnectionTexts.drafts[selected] ?? "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Failed to copy draft:", error);
    }
  };

  return (
    <Card className="border-amber-200/30 bg-amber-950/10 text-slate-100">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{offlineConnectionTexts.title}</CardTitle>
          <Badge variant="outline" className="border-amber-300/40 text-amber-200">
            선택형 안내
          </Badge>
        </div>
        <CardDescription className="text-xs text-slate-300">
          {offlineConnectionTexts.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-slate-400">
          {offlineConnectionTexts.helperLine}
        </p>
        <div className="flex flex-wrap gap-2">
          {offlineConnectionTexts.options.map((option) => (
            <Button
              key={option}
              type="button"
              variant={option === selected ? "secondary" : "outline"}
              className="h-8 text-xs"
              onClick={() => setSelected(option)}
            >
              {option}
            </Button>
          ))}
        </div>
        <div className="rounded-lg border border-white/10 bg-slate-900/40 p-3 text-sm text-slate-200">
          {draft}
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-400">
            {offlineConnectionTexts.selectPrompt}
          </p>
          <Button type="button" size="sm" onClick={handleCopy}>
            {copied ? offlineConnectionTexts.copiedLabel : offlineConnectionTexts.copyLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
