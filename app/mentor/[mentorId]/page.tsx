"use client";

// 멘토 전용 채팅 화면: 멘토 스레드 로드 및 메시지 송수신을 처리합니다.
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InputPanel } from "@/components/chat/input-panel";
import { MessageBubble } from "@/components/chat/message-bubble";
import { uiLabels, uiStatusMessages } from "@/lib/text";

type Mentor = {
  id: string;
  displayName: string;
  mbtiType: string;
  groupName: string;
  intro: string;
};

type Conversation = {
  id: string;
  status: "idle" | "waiting" | "replied" | "error" | "closed";
  lastMessageAt: string;
};

type MentorMessage = {
  id: string;
  clientMessageId?: string;
  role: "user" | "mentor";
  content: string;
  createdAt: string;
};

export default function MentorChatPage({
  params,
}: {
  params: { mentorId: string };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const conversationIdParam = searchParams.get("conversationId");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [mentor, setMentor] = useState<Mentor | null>(null);
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const mergeMessages = (prev: MentorMessage[], incoming: MentorMessage[]) => {
    const seenIds = new Set(prev.map((msg) => msg.id));
    const seenClientIds = new Set(
      prev.map((msg) => msg.clientMessageId).filter(Boolean) as string[]
    );
    const merged = [...prev];
    for (const msg of incoming) {
      if (seenIds.has(msg.id)) continue;
      if (msg.clientMessageId && seenClientIds.has(msg.clientMessageId)) continue;
      merged.push(msg);
      seenIds.add(msg.id);
      if (msg.clientMessageId) {
        seenClientIds.add(msg.clientMessageId);
      }
    }
    return merged;
  };

  const cursor = useMemo(() => {
    if (messages.length === 0) return null;
    const last = messages[messages.length - 1];
    return `${new Date(last.createdAt).toISOString()}|${last.id}`;
  }, [messages]);

  useEffect(() => {
    const init = async () => {
      try {
        setIsLoading(true);
        let conversationId = conversationIdParam;
        if (!conversationId) {
          const conversationRes = await fetch(
            `/api/mentors/${params.mentorId}/conversation`,
            { method: "POST" }
          );
          if (conversationRes.ok) {
            const conversationData = await conversationRes.json();
            setConversation(conversationData.conversation);
            setMentor(conversationData.mentor);
            conversationId = conversationData.conversation.id;
          }
        }

        if (conversationId) {
          const detailRes = await fetch(`/api/conversations/${conversationId}`);
          if (!detailRes.ok) {
            throw new Error("Failed to load conversation");
          }
          const detailData = await detailRes.json();
          setConversation(detailData.conversation);
          setMentor(detailData.mentor);
          setMessages(detailData.messages ?? []);
          setIsOwner(detailData.isOwner ?? null);
        }
      } catch (err) {
        console.error(err);
        setError(uiStatusMessages.mentor.conversationLoadError);
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, [params.mentorId, conversationIdParam]);

  useEffect(() => {
    if (!conversation?.id) return;

    const pollNewMessages = async () => {
      const url = cursor
        ? `/api/conversations/${conversation.id}/messages?after=${encodeURIComponent(cursor)}`
        : `/api/conversations/${conversation.id}/messages`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      if (data.messages?.length) {
        setMessages((prev) => mergeMessages(prev, data.messages));
      }
    };

    const pollStatus = async () => {
      const res = await fetch(`/api/conversations/${conversation.id}`);
      if (!res.ok) return;
      const data = await res.json();
      setConversation(data.conversation);
    };

    const msgInterval = setInterval(pollNewMessages, 4000);
    const statusInterval = setInterval(pollStatus, 6000);

    return () => {
      clearInterval(msgInterval);
      clearInterval(statusInterval);
    };
  }, [conversation?.id, cursor]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (content: string) => {
    let activeConversationId = conversation?.id ?? null;
    if (!activeConversationId) {
      const conversationRes = await fetch(
        `/api/mentors/${params.mentorId}/conversation`,
        { method: "POST" }
      );
      if (!conversationRes.ok) {
        setError(uiStatusMessages.mentor.conversationLoadError);
        return;
      }
      const conversationData = await conversationRes.json();
      setConversation(conversationData.conversation);
      setMentor(conversationData.mentor);
      activeConversationId = conversationData.conversation.id;
    }

    const clientMessageId = crypto.randomUUID();
    const optimisticMessage: MentorMessage = {
      id: clientMessageId,
      role: isOwner === false ? "mentor" : "user",
      content,
      createdAt: new Date().toISOString(),
      clientMessageId,
    };
    setMessages((prev) => [...prev, optimisticMessage]);
    setConversation((prev) =>
      prev ? { ...prev, status: "waiting" } : prev
    );

    try {
      setIsSending(true);
      const res = await fetch(
        `/api/conversations/${activeConversationId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, clientMessageId }),
        }
      );
      if (!res.ok) {
        throw new Error("Message send failed");
      }
      const data = await res.json();
      if (data?.message) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === clientMessageId
              ? {
                  ...msg,
                  id: data.message.id,
                  createdAt: data.message.createdAt,
                  clientMessageId: data.message.clientMessageId ?? clientMessageId,
                }
              : msg
          )
        );
      }
    } catch (err) {
      console.error(err);
      setError(uiStatusMessages.mentor.messageSendError);
    } finally {
      setIsSending(false);
    }
  };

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
          {error && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-3 text-xs text-amber-100">
              {error}
            </div>
          )}
          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              role={msg.role === "mentor" ? "assistant" : "user"}
              content={msg.content}
              timestamp={msg.createdAt}
            />
          ))}
          <div ref={messagesEndRef} />
        </div>
      </main>

      <InputPanel
        onSend={handleSend}
        disabled={isSending}
        placeholder={uiLabels.input.placeholderChat}
      />
    </div>
  );
}
