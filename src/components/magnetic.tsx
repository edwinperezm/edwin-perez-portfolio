"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type MagneticProps = {
  children: ReactNode;
  className?: string;
  strength?: number;
};

export function Magnetic({ children, className, strength = 0.32 }: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);

  function reset() {
    const node = ref.current;
    if (!node) return;
    node.style.transition = "transform var(--duration-slow) var(--ease-out-smooth)";
    node.style.transform = "translate3d(0, 0, 0)";
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const node = ref.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    const x = (event.clientX - (box.left + box.width / 2)) * strength;
    const y = (event.clientY - (box.top + box.height / 2)) * strength;
    node.style.transition = "transform var(--duration-micro) linear";
    node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  return (
    <div
      ref={ref}
      className={cn("inline-flex will-change-transform", className)}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      {children}
    </div>
  );
}
