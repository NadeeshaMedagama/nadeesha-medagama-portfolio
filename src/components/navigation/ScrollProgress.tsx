"use client";

import { useRef } from "react";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { cn } from "@/lib/cn";

/** A thin track with an amber fill showing how far through the page the visitor is. */
export function ScrollProgress({
  orientation,
  className,
}: {
  orientation: "vertical" | "horizontal";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollProgress(ref);
  const vertical = orientation === "vertical";
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none bg-rule transition-opacity", className)}
      style={{ ["--progress" as string]: 0 }}
    >
      <div
        className={cn("size-full bg-glow", vertical ? "origin-top" : "origin-left")}
        style={{
          transform: vertical ? "scaleY(var(--progress))" : "scaleX(var(--progress))",
        }}
      />
    </div>
  );
}
