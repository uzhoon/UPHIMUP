"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function signInWithGoogle() {
  const supabase = await createSupabaseServerClient();
  const origin =
    (await headers()).get("origin") ??
    process.env.NEXT_PUBLIC_URL ??
    "http://localhost:3000";

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=/`,
    },
  });

  if (error || !data?.url) {
    redirect("/auth?error=oauth");
  }

  redirect(data.url);
}

export async function signInAnonymously(formData?: FormData) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInAnonymously();

  if (error) {
    console.error("Anonymous sign-in error:", error);
    redirect("/auth?error=anonymous");
  }

  const nextPath = formData?.get("next")?.toString();
  redirect(nextPath && nextPath.startsWith("/") ? nextPath : "/chat/mom?anon=1");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect("/");
}
