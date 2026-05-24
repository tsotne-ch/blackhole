"use client";

import type { AvatarState } from "@/types/interview";
import { cn } from "@/lib/cn";

interface AnimatedAIAvatarProps {
  state: AvatarState;
  className?: string;
}

export function AnimatedAIAvatar({ state, className }: AnimatedAIAvatarProps) {
  return (
    <div
      className={cn("relative flex h-52 w-52 items-center justify-center", className)}
      aria-hidden
    >
      <div
        className={cn(
          "absolute h-[168px] w-[168px] rounded-full border border-dashed transition-opacity duration-500",
          state === "thinking"
            ? "border-accent-indigo/30 opacity-100 animate-ring-spin"
            : "border-white/[0.06] opacity-30",
        )}
      />

      {state === "speaking" && (
        <div className="absolute h-40 w-40 rounded-full border border-accent-purple/20 opacity-50" />
      )}

      {state === "listening" && (
        <div className="absolute h-36 w-36 rounded-full border border-accent-blue/25" />
      )}

      <div
        className={cn(
          "relative h-28 w-28 animate-orb-float rounded-full transition-all duration-500",
          "bg-[radial-gradient(circle_at_35%_30%,#2a2f42_0%,#12151e_55%,#08090d_100%)]",
          "ring-1 ring-white/10 shadow-glass",
          state === "speaking" && "ring-accent-purple/25",
          state === "listening" && "ring-accent-blue/20",
          state === "thinking" && "ring-accent-indigo/20",
        )}
      >
        <div
          className={cn(
            "absolute inset-0 rounded-full opacity-80",
            "bg-[radial-gradient(circle_at_28%_22%,rgba(139,92,246,0.35),transparent_48%)]",
            state === "thinking" &&
              "bg-[linear-gradient(105deg,transparent_20%,rgba(99,102,241,0.25)_45%,transparent_70%)] bg-[length:220%_100%] animate-shimmer",
          )}
        />
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_72%_78%,rgba(59,130,246,0.2),transparent_45%)]" />

        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className={cn(
              "h-3 w-3 rounded-full transition-all duration-300",
              state === "speaking" && "bg-white/95 animate-pulse",
              state === "listening" && "bg-accent-blue",
              state === "thinking" && "bg-accent-indigo/90",
              state === "idle" && "bg-white/75",
            )}
          />
        </div>
      </div>
    </div>
  );
}
