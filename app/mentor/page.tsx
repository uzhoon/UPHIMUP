"use client";

// 멘토 대화함: 멘토별 스레드 목록을 제공한다.
import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { uiEmptyMessages, uiLabels, uiStatusMessages } from "@/lib/text";

type MentorInboxItem = {
  conversationId: string;
  hasNew: boolean;
  conversationCount: number;
  statusIndicator:
    | "urgent"
    | "unread_over_1h"
    | "unread_under_1h"
    | "read_no_reply_over_10m"
    | "read_no_reply_under_10m"
    | "replied";
  status: "idle" | "waiting" | "replied" | "error" | "closed";
  lastMessageAt: string;
  requester: {
    id: string;
    email: string | null;
    name: string | null;
    nickname: string | null;
    isAnonymous: boolean | null;
  };
  mentor: {
    id: string;
    name: string;
    mbti: string;
    group: string;
  };
  lastMessagePreview: string | null;
};

export default function MentorInboxPage() {
  const [items, setItems] = useState<MentorInboxItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [urgentCount, setUrgentCount] = useState(0);
  const [showUrgentPopup, setShowUrgentPopup] = useState(false);
  const [firstUrgentId, setFirstUrgentId] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/mentors/conversations");
        if (!res.ok) {
          throw new Error("Failed to load mentor inbox");
        }
        const data = await res.json();
        const nextItems = data.items ?? [];
        setItems(nextItems);
        const nextUrgentCount = nextItems.filter(
          (item: MentorInboxItem) => item.statusIndicator === "urgent"
        ).length;
        setUrgentCount(nextUrgentCount);
        const nextFirstUrgent =
          nextItems.find(
            (item: MentorInboxItem) => item.statusIndicator === "urgent"
          )?.conversationId ?? null;
        setFirstUrgentId(nextFirstUrgent);
        if (nextUrgentCount > 0) {
          setShowUrgentPopup(true);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, []);

  const statusLabel = (status: MentorInboxItem["status"]) => {
    switch (status) {
      case "waiting":
        return uiStatusMessages.mentor.statusWaiting;
      case "replied":
        return uiStatusMessages.mentor.statusReplied;
      case "error":
        return uiStatusMessages.mentor.statusError;
      case "closed":
        return uiStatusMessages.mentor.statusClosed;
      default:
        return uiStatusMessages.mentor.statusIdle;
    }
  };

  const getRequesterLabel = (requester: MentorInboxItem["requester"]) => {
    if (requester.isAnonymous) {
      return uiLabels.chat.mentorInboxAnonymous;
    }
    if (requester.nickname) {
      return requester.nickname;
    }
    if (requester.email) {
      return requester.email.split("@")[0];
    }
    if (requester.name) {
      return requester.name;
    }
    return uiLabels.chat.mentorInboxAnonymous;
  };

  const formatLastMessageAt = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString("ko-KR", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const statusDotClass = (status: MentorInboxItem["statusIndicator"]) => {
    switch (status) {
      case "urgent":
        return "bg-red-600";
      case "unread_over_1h":
        return "bg-rose-500";
      case "unread_under_1h":
        return "bg-amber-400";
      case "read_no_reply_over_10m":
        return "bg-orange-400";
      case "read_no_reply_under_10m":
        return "bg-yellow-300";
      case "replied":
      default:
        return "bg-emerald-400";
    }
  };

  const statusDotLabel = (status: MentorInboxItem["statusIndicator"]) => {
    switch (status) {
      case "urgent":
        return "긴급 대화";
      case "unread_over_1h":
        return "안읽은 메시지 (1시간 이상)";
      case "unread_under_1h":
        return "안읽은 메시지 (1시간 이내)";
      case "read_no_reply_over_10m":
        return "읽음 후 미답변 (10분 이상)";
      case "read_no_reply_under_10m":
        return "읽음 후 미답변 (10분 이내)";
      case "replied":
      default:
        return "답변 완료";
    }
  };

  return (
    <div className="min-h-dvh bg-slate-950 px-4 py-10 text-slate-100">
      {showUrgentPopup && urgentCount > 0 && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-md rounded-2xl border border-red-500/40 bg-slate-900 p-6 shadow-xl">
            <div className="space-y-3">
              <p className="text-sm font-semibold text-red-200">
                {uiStatusMessages.mentor.urgentPopupTitle}
              </p>
              <p className="text-sm text-slate-300">
                {uiStatusMessages.mentor.urgentPopupBody}
              </p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {urgentCount}건
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowUrgentPopup(false)}
                  >
                    {uiLabels.chat.close}
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => {
                      setShowUrgentPopup(false);
                      if (firstUrgentId) {
                        const el = document.getElementById(
                          `urgent-${firstUrgentId}`
                        );
                        el?.scrollIntoView({ behavior: "smooth", block: "center" });
                      }
                    }}
                  >
                    {uiStatusMessages.mentor.urgentPopupCta}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold">{uiLabels.chat.mentorInboxTitle}</h1>
          <p className="text-sm text-slate-400">{uiLabels.chat.mentorInboxSubtitle}</p>
          <p className="text-xs text-slate-500">{uiStatusMessages.mentor.inboxGuide}</p>
        </header>

        {isLoading ? (
          <div className="text-sm text-slate-400">{uiStatusMessages.sessions.loading}</div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-white/5 bg-slate-900/50 p-6 text-sm text-slate-300">
            {uiEmptyMessages.mentorInbox.none}
          </div>
        ) : (
          <div className="grid gap-3">
            {items.map((item) => (
              <Link
                key={item.conversationId}
                href={`/mentor/${item.mentor.id}?conversationId=${item.conversationId}`}
                id={
                  item.statusIndicator === "urgent"
                    ? `urgent-${item.conversationId}`
                    : undefined
                }
              >
                <Card className="border-white/5 bg-slate-900/60 transition hover:border-indigo-400/40">
                  <CardContent className="relative flex items-center justify-between gap-4 p-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                        <span className="text-slate-500">
                          {uiLabels.chat.mentorInboxRequester}
                        </span>
                        <span className="font-semibold text-slate-200">
                          {getRequesterLabel(item.requester)}
                        </span>
                        <span className="text-slate-500">
                          {uiLabels.chat.mentorInboxConversationCount}{" "}
                          {item.conversationCount}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className="text-slate-500">
                          {uiLabels.chat.mentorInboxMentor}
                        </span>
                        <span className="text-slate-200">
                          {item.mentor.name} ({item.mentor.mbti})
                        </span>
                        <span className="text-slate-500">{item.mentor.group}</span>
                      </div>
                      <p className="text-sm text-slate-300">
                        {item.lastMessagePreview ??
                          uiEmptyMessages.mentorInbox.summaryFallback}
                      </p>
                      <p className="text-xs text-slate-500">
                        {uiLabels.chat.mentorInboxLastMessage} ·{" "}
                        {formatLastMessageAt(item.lastMessageAt)}
                      </p>
                    </div>
                    <Badge variant="outline" className="border-indigo-500/40 text-indigo-200">
                      {statusLabel(item.status)}
                    </Badge>
                    <span
                      className={`absolute right-3 top-3 h-2.5 w-2.5 rounded-full ${statusDotClass(
                        item.statusIndicator
                      )}`}
                      aria-label={statusDotLabel(item.statusIndicator)}
                      title={statusDotLabel(item.statusIndicator)}
                    />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
