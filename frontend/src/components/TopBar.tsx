"use client";

import { BlackholeLogo } from "./BlackholeLogo";
import { formatTimer } from "@/lib/api";
import { cn } from "@/lib/cn";

interface TopBarProps {
  role: string;
  questionElapsedSeconds: number;
  questionNumber: number;
  totalQuestions: number;
  connected: boolean;
}

export function TopBar({
  role,
  questionElapsedSeconds,
  questionNumber,
  totalQuestions,
  connected,
}: TopBarProps) {
  return (
    <header className="relative z-20 flex h-[4.25rem] shrink-0 items-center justify-between border-b border-white/[0.05] bg-charcoal/70 px-6 backdrop-blur-xl">
      <BlackholeLogo size="sm" />

      <div className="absolute left-1/2 -translate-x-1/2 text-center">
        <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-white/35">
          NovaCircuit · Live
        </p>
        <p className="mt-0.5 text-sm font-medium text-white/90">{role}</p>
      </div>

      <div className="flex items-center gap-6">
        <div className="text-right">
          <p className="text-[10px] font-medium uppercase tracking-wider text-white/30">
            Question {questionNumber || 1}
            {totalQuestions > 0 ? ` / ${totalQuestions}` : ""}
          </p>
          <p
            className={cn(
              "font-mono text-lg font-medium tabular-nums tracking-tight text-accent-indigo",
            )}
          >
            {formatTimer(questionElapsedSeconds)}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-white/50">
          <span
            className={cn(
              "h-2 w-2 rounded-full",
              connected ? "bg-emerald-400" : "bg-amber-500",
            )}
          />
          <span>{connected ? "Connected ●" : "Reconnecting"}</span>
        </div>
      </div>
    </header>
  );
}
