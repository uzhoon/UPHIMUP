"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MessageBubble } from "@/components/chat/message-bubble";
import { uiEmptyMessages, uiLabels, uiStatusMessages } from "@/lib/text";

type Mentor = {
  id: string;
  displayName: string;
  mbtiType: string;
  groupName: string;
};

type Conversation = {
  id: string;
  status: "idle" | "waiting" | "replied" | "error" | "closed";
  lastMessageAt: string;
};

type MentorMessage = {
  id: string;
  role: "user" | "mentor";
  content: string;
  createdAt: string;
};

export default function MentorConversationDetailPage({
  params,
}: {
  params: { conversationId: string };
}) {
  const router = useRouter();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [mentor, setMentor] = useState<Mentor | null>(null);
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setIsLoading(true);
        const res = await fetch(`/api/conversations/${params.conversationId}`);
        if (!res.ok) {
          throw new Error("Failed to load conversation");
        }
        const data = await res.json();
        setConversation(data.conversation ?? null);
        setMentor(data.mentor ?? null);
        setMessages(data.messages ?? []);
        await fetch(
          `/api/mentors/conversations/${params.conversationId}/read`,
          { method: "POST" }
        );
      } catch (err) {
        console.error(err);
        setError(uiStatusMessages.mentor.conversationLoadError);
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [params.conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const statusLabel = (status?: Conversation["status"]) => {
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

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950 text-slate-200">
        {uiStatusMessages.mentor.recommendationLoading}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-950 text-slate-200">
        <div className="space-y-4 text-center">
          <p className="text-sm text-slate-400">{error}</p>
          <Button onClick={() => router.back()} variant="outline">
            {uiLabels.chat.close}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 text-slate-100">
      <header className="border-b border-white/5 bg-slate-900/60 px-4 py-4">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">
              {mentor?.displayName} ({mentor?.mbtiType})
            </h1>
            <p className="text-xs text-slate-400">{mentor?.groupName}</p>
          </div>
          <Badge variant="outline" className="border-indigo-500/50 text-indigo-200">
            {statusLabel(conversation?.status)}
          </Badge>
        </div>
      </header>

      <main className="flex-1 px-4 py-6">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-white/5 bg-slate-900/50 p-6 text-sm text-slate-300">
              {uiEmptyMessages.mentorInbox.none}
            </div>
          ) : (
            messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                role={msg.role === "mentor" ? "assistant" : "user"}
                content={msg.content}
                timestamp={msg.createdAt}
              />
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>
    </div>
  );
}
