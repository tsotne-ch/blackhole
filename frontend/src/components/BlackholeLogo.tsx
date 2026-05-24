import { cn } from "@/lib/cn";

interface BlackholeLogoProps {
  className?: string;
  size?: "sm" | "md";
}

export function BlackholeLogo({ className, size = "md" }: BlackholeLogoProps) {
  const dim = size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const text = size === "sm" ? "text-sm" : "text-base";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className={cn(
          dim,
          "relative rounded-full p-[1.5px]",
          "bg-[conic-gradient(from_180deg,#8b5cf6,#6366f1,#3b82f6,#8b5cf6)]",
        )}
      >
        <div className="flex h-full w-full items-center justify-center rounded-full bg-charcoal">
          <div className="h-2 w-2 rounded-full bg-white/90" />
        </div>
      </div>
      <span className={cn("font-semibold tracking-tight text-white", text)}>
        Blackhole
      </span>
    </div>
  );
}
