import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
  as?: "div" | "section";
}

export function GlassPanel({
  children,
  className,
  as: Tag = "div",
}: GlassPanelProps) {
  return <Tag className={cn("glass-panel", className)}>{children}</Tag>;
}
