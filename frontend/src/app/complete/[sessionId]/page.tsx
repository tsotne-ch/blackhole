"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BlackholeLogo } from "@/components/BlackholeLogo";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { finishInterview, getSession } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { FinishInterviewResponse, InterviewSession } from "@/types/interview";

export default function CompletePage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [result, setResult] = useState<FinishInterviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) return;

    async function load() {
      try {
        const s = await getSession(sessionId);
        setSession(s);

        const finished = await finishInterview(sessionId);
        setResult(finished);
      } catch {
        /* best effort */
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-void">
        <div className="h-10 w-10 animate-pulse rounded-full bg-accent-indigo/25 ring-1 ring-accent-indigo/40" />
        <p className="text-sm text-white/45">Wrapping up your session…</p>
      </div>
    );
  }

  const message =
    result?.message ??
    "That concludes your interview for today. Thank you for your time. Our HR team will review your session and contact you regarding your application status. Goodbye.";

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-16">
      <div className="pointer-events-none absolute inset-0 ambient-grid opacity-40" />

      <GlassPanel className="relative z-10 w-full max-w-lg animate-fade-up p-10 text-center">
        <BlackholeLogo className="mb-8 justify-center" />

        <h1 className="text-3xl font-semibold tracking-tight text-white">
          Interview Complete
        </h1>

        <p className="mt-6 text-base leading-relaxed text-white/65">{message}</p>

        <p className="mt-4 text-sm text-white/40">
          {session?.candidateName && (
            <>
              {session.candidateName} · {session.selectedRole}
              <br />
            </>
          )}
          Questions answered: {result?.answeredCount ?? session?.answers.length ?? 0}
        </p>

        <div className="mt-10">
          <Link href="/" className="btn-ghost">
            <ArrowLeft className="h-4 w-4" />
            Return home
          </Link>
        </div>
      </GlassPanel>
    </main>
  );
}
