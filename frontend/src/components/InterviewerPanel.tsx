"use client";

import { AnimatedAIAvatar } from "./AnimatedAIAvatar";
import { GlassPanel } from "./ui/GlassPanel";
import type { AvatarState } from "@/types/interview";
import { cn } from "@/lib/cn";

interface InterviewerPanelProps {
  avatarState: AvatarState;
  statusLabel: string;
  message: string;
}

export function InterviewerPanel({
  avatarState,
  statusLabel,
  message,
}: InterviewerPanelProps) {
  return (
    <GlassPanel
      as="section"
      className="flex flex-1 flex-col items-center justify-center px-8 py-10 lg:min-h-[520px]"
    >
      <p className="mb-6 text-[10px] font-medium uppercase tracking-[0.2em] text-white/30">
        AI Interviewer
      </p>

      <AnimatedAIAvatar state={avatarState} className="mb-8" />

      <div
        className={cn(
          "mb-4 rounded-full px-4 py-1.5 text-xs font-medium",
          avatarState === "speaking" && "bg-accent-purple/15 text-accent-purple",
          avatarState === "listening" && "bg-accent-blue/15 text-accent-blue",
          avatarState === "thinking" && "bg-accent-indigo/15 text-accent-indigo",
          avatarState === "idle" && "bg-white/5 text-white/50",
        )}
      >
        {statusLabel}
      </div>

      <p className="max-w-md text-center text-[15px] leading-relaxed text-white/85">
        {message || "Preparing your interview…"}
      </p>
    </GlassPanel>
  );
}
