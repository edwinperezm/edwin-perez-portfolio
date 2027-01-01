"use client";

import { useRef } from "react";
import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

export function DrawLine({ className }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { threshold: 0.5 });
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={cn("draw-line", inView && "is-in", className)}
    />
  );
}
