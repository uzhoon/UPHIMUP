import Link from "next/link";
import { eq } from "drizzle-orm";

import { Button } from "@/components/ui/button";
import { AnonPrompt } from "@/components/home/anon-prompt";
import { PersonaSelector } from "@/components/home/persona-selector";
import { OnboardingManager } from "@/components/onboarding/onboarding-manager";
import { db } from "@/lib/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { mentorAccounts, users } from "@/lib/db/schema";
import { signOut } from "@/server/actions/auth";
import { uiLabels, uiStatusMessages } from "@/lib/text";

export default async function Home() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const userLabel = user?.email
    ? user.email.split("@")[0]
    : uiStatusMessages.auth.anonymousLabel;
  let dbUser = user
    ? (
        await db
          .select()
          .from(users)
          .where(eq(users.supabaseId, user.id))
          .limit(1)
      )[0]
    : null;

  if (user && !user.is_anonymous && !dbUser) {
    const [newUser] = await db
      .insert(users)
      .values({
        supabaseId: user.id,
        email: user.email ?? `anonymous_${user.id.replace(/-/g, "")}@uphim.anon`,
        name: user.user_metadata?.name,
        isAnonymous: user.is_anonymous ?? false,
      })
      .returning();
    dbUser = newUser ?? null;
  }

  const masterEmails = new Set(["uphimup@gmail.com", "slvna7@gmail.com"]);
  let mentorAccount =
    dbUser &&
    (
      await db
        .select()
        .from(mentorAccounts)
        .where(eq(mentorAccounts.userId, dbUser.id))
        .limit(1)
    )[0];

  if (
    dbUser &&
    user?.email &&
    masterEmails.has(user.email.toLowerCase()) &&
    !mentorAccount
  ) {
    const [created] = await db
      .insert(mentorAccounts)
      .values({
        userId: dbUser.id,
        mentorId: null,
        role: "master",
      })
      .returning();
    mentorAccount = created ?? mentorAccount;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-slate-900 via-indigo-950 to-black text-slate-100">
      <OnboardingManager />
      <main className="flex flex-1 flex-col px-4 py-16 sm:px-6 lg:px-10 animate-in fade-in duration-500">
        <section className="mx-auto w-full max-w-5xl space-y-10">
          <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:justify-end">
            {user && !user.is_anonymous ? (
              <p className="text-xs text-slate-400">{userLabel}</p>
            ) : null}
            {user && !user.is_anonymous ? (
              <form action={signOut}>
                <Button type="submit" variant="ghost" size="sm">
                  {uiLabels.auth.logout}
                </Button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link href="/auth">{uiLabels.auth.login}</Link>
                </Button>
                {!user && (
                  <Button asChild variant="outline" size="sm">
                    <Link href="/?anon=1#personas">{uiLabels.auth.anonymous}</Link>
                  </Button>
                )}
              </div>
            )}
            {mentorAccount && (
              <Button asChild variant="outline" size="sm">
                <Link href="/mentor" aria-label={uiLabels.chat.mentorModeAria}>
                  {uiLabels.chat.mentorMode}
                </Link>
              </Button>
            )}
          </div>
          <header className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {uiStatusMessages.home.headingLine1}
              <br />
              {uiStatusMessages.home.headingLine2}
            </h1>
            <p className="mt-4 text-base text-slate-300 sm:text-lg">
              {uiStatusMessages.home.subtitle}
            </p>
          </header>

          <AnonPrompt />

          <PersonaSelector />

          <p className="text-center text-xs text-slate-400">
            {uiStatusMessages.home.footer}
          </p>
        </section>
      </main>
    </div>
  );
}
