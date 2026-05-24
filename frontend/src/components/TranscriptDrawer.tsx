"use client";

import { X } from "lucide-react";
import type { TranscriptEntry } from "@/types/interview";
import { cn } from "@/lib/cn";

interface TranscriptDrawerProps {
  open: boolean;
  onClose: () => void;
  entries: TranscriptEntry[];
  liveCandidateText?: string;
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function TranscriptDrawer({
  open,
  onClose,
  entries,
  liveCandidateText,
}: TranscriptDrawerProps) {
  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
        aria-hidden={!open}
      />

      <aside
        className={cn(
          "interview-secure fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col",
          "border-l border-white/[0.06] bg-charcoal/95 backdrop-blur-2xl",
          "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open ? "translate-x-0" : "translate-x-full",
        )}
        aria-hidden={!open}
        role="dialog"
        aria-label="Interview transcript"
      >
        <div className="flex items-center justify-between border-b border-white/[0.05] px-6 py-5">
          <div>
            <h2 className="text-sm font-semibold text-white">Transcript</h2>
            <p className="text-xs text-white/40">Live session record</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-white/45 transition hover:bg-white/5 hover:text-white"
            aria-label="Close transcript"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {entries.length === 0 && !liveCandidateText ? (
            <p className="text-sm text-white/40">Conversation will appear here.</p>
          ) : (
            <ul className="space-y-5">
              {entries.map((entry, i) => (
                <li key={`${entry.question.id}-${i}`} className="space-y-3 animate-fade-up">
                  <MessageBubble
                    role="interviewer"
                    text={entry.question.text}
                    time={formatTime(entry.question.askedAt)}
                  />
                  {entry.answer && (
                    <MessageBubble
                      role="candidate"
                      text={entry.answer.answerText}
                      time={formatTime(entry.answer.answeredAt)}
                    />
                  )}
                </li>
              ))}

              {liveCandidateText && (
                <li className="animate-fade-up">
                  <MessageBubble
                    role="candidate"
                    text={liveCandidateText}
                    time="Now"
                    live
                  />
                </li>
              )}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}

function MessageBubble({
  role,
  text,
  time,
  live,
}: {
  role: "interviewer" | "candidate";
  text: string;
  time: string;
  live?: boolean;
}) {
  const isAi = role === "interviewer";

  return (
    <div
      className={cn(
        "rounded-xl border p-4",
        isAi
          ? "ml-0 border-accent-purple/20 bg-accent-purple/[0.06]"
          : "ml-6 border-white/[0.06] bg-graphite/50",
        live && "ring-1 ring-accent-blue/20",
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span
          className={cn(
            "text-[10px] font-medium uppercase tracking-wider",
            isAi ? "text-accent-purple/90" : "text-accent-blue/90",
          )}
        >
          {isAi ? "Interviewer" : "You"}
          {live && " · live"}
        </span>
        <time className="text-[10px] text-white/30">{time}</time>
      </div>
      <p className="text-sm leading-relaxed text-white/80">{text}</p>
    </div>
  );
}
