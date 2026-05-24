"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { InterviewerPanel } from "@/components/InterviewerPanel";
import { CandidatePanel } from "@/components/CandidatePanel";
import { CallControls } from "@/components/CallControls";
import { TranscriptDrawer } from "@/components/TranscriptDrawer";
import { InterviewIntegrityOverlay } from "@/components/InterviewIntegrityOverlay";
import { useInterviewCall } from "@/hooks/useInterviewCall";
import { useInterviewIntegrity } from "@/hooks/useInterviewIntegrity";
import { API_BASE } from "@/lib/api";

export default function InterviewCallPage() {
  const params = useParams();
  const sessionId = params.sessionId as string;
  const [drawerOpen, setDrawerOpen] = useState(false);

  const inCall = true;
  const { tabAway, violationCount, tabSwitchCount, violations } =
    useInterviewIntegrity(inCall);

  const {
    session,
    aiMessage,
    questionElapsedSeconds,
    questionNumber,
    totalQuestions,
    phase,
    error,
    ending,
    avatarState,
    statusLabel,
    transcript,
    speech,
    tts,
    handleMicToggle,
    handleEndInterview,
    retryInit,
  } = useInterviewCall(sessionId);

  useEffect(() => {
    if (!sessionId || violations.length === 0) return;
    sessionStorage.setItem(
      `blackhole_integrity_${sessionId}`,
      JSON.stringify(violations),
    );
  }, [sessionId, violations]);

  const controlsDisabled =
    phase === "loading" ||
    phase === "speaking" ||
    phase === "thinking" ||
    phase === "submitting" ||
    phase === "error" ||
    tabAway;

  if (phase === "loading" && !session) {
    return (
      <div className="interview-secure flex min-h-screen flex-col items-center justify-center gap-4 bg-void px-6">
        <div className="h-10 w-10 animate-pulse rounded-full bg-accent-indigo/20 ring-1 ring-accent-indigo/30" />
        <p className="text-sm text-white/45">Connecting to interview room…</p>
        <p className="max-w-sm text-center text-xs text-white/25">
          Loading session from {API_BASE}
        </p>
      </div>
    );
  }

  if (phase === "error" && !session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-void px-6">
        <div className="max-w-md rounded-2xl border border-red-500/20 bg-red-500/10 p-6 text-center">
          <p className="text-sm font-medium text-red-200">Could not connect</p>
          <p className="mt-2 text-sm text-white/55">{error}</p>
        </div>
        <div className="flex gap-3">
          <button type="button" onClick={retryInit} className="btn-primary">
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
          <Link href="/" className="btn-ghost">
            Back home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="interview-secure relative flex min-h-screen flex-col overflow-hidden bg-void">
      <InterviewIntegrityOverlay
        tabAway={tabAway}
        violationCount={violationCount}
        tabSwitchCount={tabSwitchCount}
      />

      <div className="pointer-events-none absolute inset-0 ambient-grid opacity-40" />

      <TopBar
        role={session?.selectedRole ?? "Interview"}
        questionElapsedSeconds={questionElapsedSeconds}
        questionNumber={questionNumber}
        totalQuestions={totalQuestions}
        connected={!error && phase !== "error" && !tabAway}
      />

      {error && (
        <div className="relative z-20 mx-6 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-100/90">
          <span>{error}</span>
          <button
            type="button"
            onClick={retryInit}
            className="text-xs font-medium text-amber-200 underline hover:text-white"
          >
            Retry
          </button>
        </div>
      )}

      {!speech.supported && (
        <div className="relative z-20 mx-6 mt-3 rounded-xl border border-white/10 bg-graphite/60 px-4 py-2.5 text-xs text-white/50">
          Speech recognition is not supported in this browser. Use Chrome or Edge for voice input.
        </div>
      )}

      <div className="relative z-10 flex flex-1 flex-col gap-4 p-5 pb-36 lg:flex-row lg:p-6">
        <InterviewerPanel
          avatarState={avatarState}
          statusLabel={statusLabel}
          message={aiMessage}
        />
        <CandidatePanel
          name={
            session?.candidateFirstName?.trim() ||
            session?.candidateName?.trim().split(/\s+/)[0] ||
            "Candidate"
          }
          liveTranscript={speech.displayText}
          listening={speech.listening}
          statusLabel={
            speech.listening ? "Listening" : phase === "submitting" ? "Saving" : "Ready"
          }
        />
      </div>

      <CallControls
        listening={speech.listening}
        micSupported={speech.supported}
        aiMuted={tts.muted}
        disabled={controlsDisabled}
        onMicToggle={handleMicToggle}
        onTranscriptToggle={() => setDrawerOpen(true)}
        onAiMuteToggle={tts.toggleMute}
        onEndInterview={handleEndInterview}
        ending={ending}
      />

      <TranscriptDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        entries={transcript}
        liveCandidateText={speech.listening ? speech.displayText : undefined}
      />
    </div>
  );
}
