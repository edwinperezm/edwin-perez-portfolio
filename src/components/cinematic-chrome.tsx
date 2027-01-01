"use client";

import { motion, useScroll, useSpring } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

export function CinematicChrome({ hideBar = false }: { hideBar?: boolean } = {}) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <>
      <div className="grain" aria-hidden="true" />
      {!hideBar && (
        <motion.div
          aria-hidden="true"
          className="fixed top-0 right-0 left-0 z-60 h-px origin-left bg-fg"
          style={reduce ? { scaleX: 0 } : { scaleX }}
        />
      )}
    </>
  );
}
