"use client";

// 멘토 추천 모달: 추천 결과 표시 및 멘토 전용 채팅으로 이동

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, AlertCircle } from "lucide-react";
import { MentorCard } from "./mentor-card";
import { uiLabels, uiStatusMessages } from "@/lib/text";

interface MentorRecommendationModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  conversationId: string;
  userId?: string;
  messages: Array<{ role: string; content: string }>;
}

type MentorRecommendation = {
  mentorId: string;
  mbtiType: string;
  displayName: string;
  groupName: string;
  styleTags: string[];
  matchPercent: number;
  reasons: string[];
};

export function MentorRecommendationModal({
  isOpen,
  onOpenChange,
  conversationId,
  userId,
  messages,
}: MentorRecommendationModalProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [recommendations, setRecommendations] = useState<MentorRecommendation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [selectedMentorId, setSelectedMentorId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && recommendations.length === 0 && !isLoading) {
      fetchRecommendations();
    }
  }, [isOpen]);

  const fetchRecommendations = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/mentors/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          userId,
          messages,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch recommendations");
      }

      const data = await response.json();
      setRecommendations(data.top3);
    } catch (err) {
      console.error(err);
      setError(uiStatusMessages.mentor.recommendationError);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartMentorChat = async (mentorId?: string) => {
    const targetId = mentorId ?? selectedMentorId;
    if (!targetId) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/mentors/${targetId}/conversation`, {
        method: "POST",
      });
      if (!response.ok) {
        throw new Error("Failed to init conversation");
      }
      const data = await response.json();
      onOpenChange(false);
      router.push(`/mentor/${targetId}?conversationId=${data.conversation.id}`);
    } catch (err) {
      console.error(err);
      setError(uiStatusMessages.mentor.conversationLoadError);
      // 대화 생성 실패 시에도 멘토 대화 시작 화면으로 이동
      onOpenChange(false);
      router.push(`/mentor/${targetId}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnect = () => {
    if (!selectedMentorId) return;
    onOpenChange(false);
    handleStartMentorChat(selectedMentorId);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md sm:max-w-3xl bg-slate-900 border-slate-700 text-slate-100 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl sm:text-2xl">
            {uiLabels.chat.mentorChat}
          </DialogTitle>
          <DialogDescription className="text-slate-400">
            {uiStatusMessages.mentor.recommendationNotice}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 mb-4">
          <p className="text-xs text-indigo-400 font-medium text-center bg-indigo-950/30 py-2 rounded-full border border-indigo-500/20">
            ✨ {uiStatusMessages.mentor.recommendationNotice}
          </p>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="h-10 w-10 animate-spin text-indigo-500" />
            <p className="text-slate-400 animate-pulse">
              {uiStatusMessages.mentor.recommendationLoading}
            </p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-10 space-y-4 text-center">
            <AlertCircle className="h-10 w-10 text-red-400" />
            <p className="text-slate-300">{error}</p>
            <Button onClick={fetchRecommendations} variant="outline" className="border-slate-600 text-slate-200">
              {uiLabels.chat.retry}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {recommendations.map((mentor) => (
              <MentorCard
                key={mentor.mentorId}
                mentor={mentor}
                selected={selectedMentorId === mentor.mentorId}
                onClick={() => {
                  setSelectedMentorId(mentor.mentorId);
                  handleStartMentorChat(mentor.mentorId);
                }}
              />
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2 mt-4">
          <Button variant="ghost" onClick={() => onOpenChange(false)} className="text-slate-400 hover:text-slate-200 hover:bg-slate-800">
            {uiLabels.chat.close}
          </Button>
          <Button 
            onClick={handleConnect} 
            disabled={!selectedMentorId || isLoading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            {uiLabels.chat.mentorStart}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
