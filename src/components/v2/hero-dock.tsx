"use client";

import { motion } from "motion/react";

export function HeroDock({ heroReady }: { heroReady: boolean }) {
  const intro = (delay: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: heroReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 },
    transition: {
      delay: heroReady ? delay : 0,
      duration: 0.48,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  });

  return (
    <div className="hero-dock-spacer relative mt-6 flex flex-wrap items-center justify-center gap-3 md:mt-8">
      <motion.a href="#work" className="cta cta-outline w-fit" aria-label="View work" {...intro(0.08)}>
        View work
      </motion.a>
      <motion.a href="#contact" className="cta w-fit" aria-label="Let’s talk" {...intro(0.16)}>
        Let’s talk
        <span data-arrow aria-hidden="true">→</span>
      </motion.a>
    </div>
  );
}
