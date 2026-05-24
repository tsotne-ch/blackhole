"use client";

import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/cn";

interface InterviewIntegrityOverlayProps {
  tabAway: boolean;
  violationCount: number;
  tabSwitchCount: number;
}

export function InterviewIntegrityOverlay({
  tabAway,
  violationCount,
  tabSwitchCount,
}: InterviewIntegrityOverlayProps) {
  const showOverlay = tabAway;
  const showBanner = violationCount > 0 && !tabAway;

  return (
    <>
      {showOverlay && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-void/95 backdrop-blur-md"
          role="alert"
          aria-live="assertive"
        >
          <div className="mx-6 max-w-md rounded-2xl border border-amber-500/25 bg-graphite/90 p-8 text-center">
            <AlertTriangle className="mx-auto mb-4 h-10 w-10 text-amber-400" />
            <h2 className="text-lg font-semibold text-white">Return to the interview</h2>
            <p className="mt-2 text-sm text-white/55">
              Tab switches and leaving this window are monitored. Content is hidden until
              you return.
            </p>
            {tabSwitchCount > 0 && (
              <p className="mt-4 text-xs text-amber-200/80">
                Focus events recorded: {tabSwitchCount}
              </p>
            )}
          </div>
        </div>
      )}

      {showBanner && (
        <div
          className={cn(
            "fixed left-1/2 top-20 z-[90] -translate-x-1/2",
            "rounded-full border border-amber-500/20 bg-charcoal/95 px-4 py-2",
            "text-xs text-amber-200/90 backdrop-blur-sm",
          )}
          role="status"
        >
          Interview integrity mode — copying and tab switches are restricted
          {violationCount > 1 && ` (${violationCount} events)`}
        </div>
      )}
    </>
  );
}
