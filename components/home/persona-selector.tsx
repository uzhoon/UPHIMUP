"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import {
  getBasicPersonas,
  getEnneagramPersonas,
  type Persona,
} from "@/lib/ai/personas";
import { getUserSessions } from "@/server/actions/chat";
import { uiLabels, uiStatusMessages } from "@/lib/text";

const cardClasses =
  "group h-full flex-col items-center gap-4 rounded-3xl border border-white/5 bg-slate-800/60 p-6 text-center text-slate-100 shadow-xl shadow-black/30 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:bg-slate-700/50 focus-visible:ring-1 focus-visible:ring-white/20";

function PersonaCard({ persona }: { persona: Persona }) {
  return (
    <Button
      variant="ghost"
      className={cardClasses}
      asChild
      aria-label={`${persona.name} 선택`}
    >
      <Link href={`/chat/${persona.id}`}>
        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-white/5 text-slate-200 shadow-inner shadow-black/20">
          <Image
            src={persona.icon}
            alt={`${persona.name} 아이콘`}
            width={32}
            height={32}
            className="h-12 w-12 object-cover opacity-90"
          />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            {persona.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {persona.description}
          </p>
        </div>
      </Link>
    </Button>
  );
}

export function PersonaSelector() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isResuming, setIsResuming] = useState(false);
  const [resumeStatus, setResumeStatus] = useState<string | null>(null);
  const router = useRouter();
  const basicPersonas = getBasicPersonas();
  const enneagramPersonas = getEnneagramPersonas();

  const handleResume = async () => {
    setIsResuming(true);
    setResumeStatus(uiStatusMessages.resume.checking);
    try {
      const sessions = await getUserSessions({ limit: 1 });
      if (sessions.length === 0) {
        setResumeStatus(uiStatusMessages.resume.continue);
        router.push("/chat/mom");
        return;
      }
      const latestSession = sessions[0];
      sessionStorage.setItem("resumeSessionId", latestSession.id);
      setResumeStatus(uiStatusMessages.resume.preparing);
      router.push(`/chat/${latestSession.personaId}`);
    } catch (error) {
      console.error("Failed to resume latest session:", error);
      setResumeStatus(uiStatusMessages.resume.preparing);
      router.push("/chat/mom");
    } finally {
      setIsResuming(false);
    }
  };

  return (
    <div className="space-y-6">
      <section
        id="personas"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
      >
        {basicPersonas.map((persona) => (
          <PersonaCard key={persona.id} persona={persona} />
        ))}
      </section>

      <div className="flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsExpanded((prev) => !prev)}
        >
          {isExpanded
            ? uiLabels.persona.toggleBasic
            : uiLabels.persona.toggleEnneagram}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleResume}
          disabled={isResuming}
        >
          {uiLabels.persona.resume}
        </Button>
      </div>

      {resumeStatus && (
        <p className="text-center text-xs text-slate-400">{resumeStatus}</p>
      )}

      {isExpanded && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {enneagramPersonas.map((persona) => (
            <PersonaCard key={persona.id} persona={persona} />
          ))}
        </section>
      )}
    </div>
  );
}
