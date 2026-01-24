"use client";

import { useSearchParams } from "next/navigation";
import { uiStatusMessages } from "@/lib/text";

export function AnonPrompt() {
  const searchParams = useSearchParams();
  const show = searchParams.get("anon") === "1";

  if (!show) return null;

  return (
    <div className="rounded-2xl border border-amber-300/60 bg-slate-900/50 px-4 py-3 text-center text-base text-amber-50 shadow-lg shadow-amber-500/20">
      {uiStatusMessages.home.anonPrompt}
    </div>
  );
}
