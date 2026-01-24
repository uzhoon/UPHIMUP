import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { signInWithGoogle, signInAnonymously } from "@/server/actions/auth";
import { authErrorMessages } from "@/lib/text/system/errors";
import { uiLabels } from "@/lib/text/ui/labels";
import { uiStatusMessages } from "@/lib/text/ui/status";

type AuthPageProps = {
  searchParams?: Promise<{
    error?: string;
    next?: string;
  }>;
};

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const params = await searchParams;
  const errorMessage = params?.error
    ? authErrorMessages[params.error]
    : undefined;
  const nextPath = params?.next ?? "/";
  const resolvedNextPath = nextPath.startsWith("/chat/")
    ? nextPath
    : "/chat/mom?anon=1";

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-slate-900 via-indigo-950 to-black text-slate-100">
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 sm:px-6 lg:px-10 animate-in fade-in duration-500">
        <Card className="w-full max-w-xl space-y-6 bg-slate-900/60 p-8 text-center">
          <div className="space-y-2">
            <Badge variant="secondary" className="uppercase">
              {uiLabels.auth.startBadge}
            </Badge>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-100">
              {uiStatusMessages.auth.heading}
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              {uiStatusMessages.auth.description}
            </p>
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-100"
            >
              {errorMessage}
            </div>
          ) : null}

          <div className="grid gap-3">
            <form action={signInWithGoogle}>
              <Button type="submit" variant="outline" className="h-12 w-full">
                {uiLabels.auth.googleContinue}
              </Button>
            </form>
            <form action={signInAnonymously}>
              <input type="hidden" name="next" value={resolvedNextPath} />
              <Button type="submit" variant="ghost" className="h-12 w-full">
                {uiLabels.auth.anonymousStart}
              </Button>
            </form>
          </div>

          <p className="text-xs text-slate-400">
            {uiStatusMessages.auth.anonymousNote}
          </p>
        </Card>
      </main>
    </div>
  );
}
