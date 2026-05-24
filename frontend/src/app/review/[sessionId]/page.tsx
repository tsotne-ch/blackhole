"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BlackholeLogo } from "@/components/BlackholeLogo";
import { getSession } from "@/lib/api";
import { getToken } from "@/lib/auth";
import type { InterviewSession, TranscriptEntry } from "@/types/interview";
import { formatTimer } from "@/lib/api";

export default function ReviewPage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) return;
    getSession(sessionId)
      .then(setSession)
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-void text-white/45">
        Loading transcript…
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-void">
        <p className="text-white/50">Session not found</p>
        <Link href="/" className="text-sm text-accent-indigo hover:underline">
          Return home
        </Link>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-void">
      <header className="relative border-b border-white/[0.05] bg-charcoal/70 px-8 py-6 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <BlackholeLogo size="sm" />
          <Link href="/" className="flex items-center gap-2 text-sm text-white/45 hover:text-white/75">
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        </div>
      </header>

      <div className="relative mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-2xl font-semibold text-white">Your responses</h1>
        <p className="mt-1 text-white/45">
          {session.candidateName} · {session.selectedRole}
        </p>
        <p className="mt-2 text-sm text-white/35">
          HR will contact you about your application status. Scores are not shown to candidates.
        </p>

        <section className="mt-10">
          <TranscriptList entries={session.transcript} />
        </section>
      </div>
    </main>
  );
}

function TranscriptList({ entries }: { entries: TranscriptEntry[] }) {
  if (!entries.length) {
    return <p className="text-white/40">No transcript entries.</p>;
  }

  return (
    <ul className="space-y-4">
      {entries.map((entry, i) => (
        <li key={`${entry.question.id}-${i}`} className="glass-panel space-y-3 p-5">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wider text-accent-purple/80">
              Interviewer
            </p>
            <p className="mt-1 text-sm text-white/85">{entry.question.text}</p>
          </div>
          {entry.answer && (
            <div className="border-t border-white/[0.05] pt-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-medium uppercase tracking-wider text-accent-blue/80">
                  You
                </p>
                {entry.answer.answerDurationSeconds != null && (
                  <span className="font-mono text-[10px] text-white/30">
                    {formatTimer(entry.answer.answerDurationSeconds)}
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-white/70">{entry.answer.answerText}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
