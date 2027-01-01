"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useMediaQuery } from "@/lib/use-media-query";

export function Cursor({ hideOverInputs = false }: { hideOverInputs?: boolean } = {}) {
  const [overInput, setOverInput] = useState(false);
  const reduce = useReducedMotion();
  const finePointer = useMediaQuery("(pointer: fine)");
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 1100, damping: 55, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 1100, damping: 55, mass: 0.5 });

  useEffect(() => {
    if (reduce || !finePointer || !isDesktop) return;
    const onMove = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      if (hideOverInputs) {
        setOverInput(
          e.target instanceof Element &&
            Boolean(e.target.closest('input, textarea, select, [contenteditable="true"]')),
        );
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [x, y, reduce, finePointer, isDesktop, hideOverInputs]);

  if (reduce || !finePointer || !isDesktop) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="cursor-dot"
      data-input={overInput || undefined}
      style={{ x: sx, y: sy, mixBlendMode: "normal" }}
    />
  );
}
