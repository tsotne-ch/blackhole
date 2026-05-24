"use client";

import type { ReactNode } from "react";
import {
  Mic,
  MicOff,
  PanelRight,
  PhoneOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/cn";

interface CallControlsProps {
  listening: boolean;
  micSupported: boolean;
  aiMuted: boolean;
  disabled?: boolean;
  onMicToggle: () => void;
  onTranscriptToggle: () => void;
  onAiMuteToggle: () => void;
  onEndInterview: () => void;
  ending?: boolean;
}

function ControlButton({
  onClick,
  active,
  danger,
  children,
  label,
  disabled,
}: {
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  children: ReactNode;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "group flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full",
        "border border-white/10 bg-graphite/90 backdrop-blur-xl transition-all duration-200",
        "hover:border-white/20 hover:bg-graphite",
        "active:scale-95 disabled:pointer-events-none disabled:opacity-35",
        active && !danger && "border-accent-indigo/40 bg-accent-indigo/10",
        danger && "hover:border-red-500/30 hover:bg-red-950/30",
      )}
    >
      {children}
    </button>
  );
}

export function CallControls({
  listening,
  micSupported,
  aiMuted,
  disabled,
  onMicToggle,
  onTranscriptToggle,
  onAiMuteToggle,
  onEndInterview,
  ending,
}: CallControlsProps) {
  return (
    <div className="pointer-events-none absolute bottom-10 left-0 right-0 z-30 flex justify-center px-4">
      <div
        className={cn(
          "pointer-events-auto flex items-center gap-3 rounded-full border border-white/10",
          "bg-charcoal/90 px-5 py-3 backdrop-blur-xl shadow-glass",
        )}
      >
        <ControlButton
          onClick={onMicToggle}
          active={listening}
          disabled={!micSupported || disabled}
          label={listening ? "Stop microphone" : "Start microphone"}
        >
          {listening ? (
            <Mic className="h-5 w-5 text-accent-blue" />
          ) : micSupported ? (
            <Mic className="h-5 w-5 text-white/75 group-hover:text-white" />
          ) : (
            <MicOff className="h-5 w-5 text-white/35" />
          )}
        </ControlButton>

        <ControlButton
          onClick={onTranscriptToggle}
          disabled={disabled}
          label="Open transcript"
        >
          <PanelRight className="h-5 w-5 text-white/70 group-hover:text-white" />
        </ControlButton>

        <ControlButton
          onClick={onAiMuteToggle}
          active={aiMuted}
          disabled={disabled}
          label={aiMuted ? "Unmute AI voice" : "Mute AI voice"}
        >
          {aiMuted ? (
            <VolumeX className="h-5 w-5 text-white/55" />
          ) : (
            <Volume2 className="h-5 w-5 text-white/75 group-hover:text-white" />
          )}
        </ControlButton>

        <div className="mx-1 h-8 w-px bg-white/10" />

        <ControlButton
          onClick={onEndInterview}
          danger
          disabled={ending || disabled}
          label="End interview"
        >
          <PhoneOff className="h-5 w-5 text-red-400" />
        </ControlButton>
      </div>
    </div>
  );
}
