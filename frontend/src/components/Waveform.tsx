"use client";

import { cn } from "@/lib/cn";

interface WaveformProps {
  active: boolean;
  className?: string;
}

const HEIGHTS = [0.35, 0.65, 1, 0.55, 0.85, 0.45, 0.75, 0.5, 0.9, 0.4];

export function Waveform({ active, className }: WaveformProps) {
  return (
    <div
      className={cn("flex h-10 items-end justify-center gap-[3px]", className)}
      aria-hidden
    >
      {HEIGHTS.map((h, i) => (
        <span
          key={i}
          className={cn(
            "w-[3px] origin-bottom rounded-full transition-colors duration-300",
            active ? "bg-accent-blue" : "bg-white/15",
            active && "animate-wave-bar",
          )}
          style={{
            height: active ? `${h * 100}%` : "4px",
            animationDelay: `${i * 0.07}s`,
            maxHeight: "36px",
          }}
        />
      ))}
    </div>
  );
}
