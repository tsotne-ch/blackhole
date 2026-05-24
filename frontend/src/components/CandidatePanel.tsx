"use client";

import { User } from "lucide-react";
import { Waveform } from "./Waveform";
import { GlassPanel } from "./ui/GlassPanel";
import { cn } from "@/lib/cn";

interface CandidatePanelProps {
  name: string;
  liveTranscript: string;
  listening: boolean;
  statusLabel: string;
}

export function CandidatePanel({
  name,
  liveTranscript,
  listening,
  statusLabel,
}: CandidatePanelProps) {
  return (
    <GlassPanel
      as="section"
      className="flex flex-1 flex-col px-8 py-10 lg:min-h-[520px]"
    >
      <div className="mb-8 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex h-11 w-11 items-center justify-center rounded-full border",
              listening
                ? "border-accent-blue/40 bg-accent-blue/10"
                : "border-white/10 bg-charcoal/80",
            )}
          >
            <User className="h-5 w-5 text-white/70" />
          </div>
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/35">
              Candidate
            </p>
            <p className="text-lg font-medium text-white">{name}</p>
          </div>
        </div>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium",
            listening
              ? "bg-accent-blue/12 text-accent-blue ring-1 ring-accent-blue/25"
              : "bg-white/5 text-white/45",
          )}
        >
          {statusLabel}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-center">
        <Waveform active={listening} className="mb-8" />

        <div
          className={cn(
            "min-h-[160px] rounded-xl border bg-void/50 p-5 transition-all duration-300",
            listening
              ? "border-accent-blue/20 ring-1 ring-accent-blue/10"
              : "border-white/[0.05]",
          )}
        >
          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/30">
            Live transcript
          </p>
          <p className="mt-4 text-sm leading-relaxed text-white/80">
            {liveTranscript || (
              <span className="text-white/30">
                Press the microphone when you&apos;re ready to answer…
              </span>
            )}
          </p>
        </div>
      </div>
    </GlassPanel>
  );
}
