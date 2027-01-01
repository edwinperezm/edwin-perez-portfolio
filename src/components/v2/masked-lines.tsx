"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/* Hero-grade masked-line reveal: every line rises out of its own overflow
  mask with a slight stagger — the same language as the intro lockup.

  The observer must live on the STATIC mask, not the moving inner span:
  the inner starts translated 115% down, fully clipped by the mask, so an
  IntersectionObserver on it reports zero intersection forever — a deadlock
  where the line can never reveal itself. */
export function MaskedLines({
  lines,
  delay = 0,
  once = true,
}: {
  lines: ReactNode[];
  /** extra delay before the first line, seconds */
  delay?: number;
  once?: boolean;
}) {
  const reduce = useReducedMotion();
  if (reduce) {
    return (
      <>
        {lines.map((line, index) => (
          <span key={index} className="mlm">
            <span className="mlm-inner">{line}</span>
          </span>
        ))}
      </>
    );
  }
  return (
    <>
      {lines.map((line, index) => (
        <motion.span
          key={index}
          className="mlm"
          initial="hidden"
          whileInView="visible"
          viewport={{ once, margin: "0px 0px -12% 0px" }}
        >
          <motion.span
            className="mlm-inner"
            variants={{
              hidden: { y: "115%" },
              visible: {
                y: "0%",
                transition: {
                  duration: 0.88,
                  ease: [0.22, 1, 0.36, 1],
                  delay: delay + index * 0.075,
                },
              },
            }}
          >
            {line}
          </motion.span>
        </motion.span>
      ))}
    </>
  );
}
