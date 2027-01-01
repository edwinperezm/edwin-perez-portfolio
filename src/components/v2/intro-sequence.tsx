"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion } from "motion/react";
import { designer } from "@/lib/portfolio";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const letters = Array.from(designer.wordmark);

export function IntroSequence({ onComplete, earlyReveal = false }: { onComplete: () => void; earlyReveal?: boolean }) {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(false);
  const [progress, setProgress] = useState(0);
  const completed = useRef(false);
  const complete = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    try {
      sessionStorage.setItem("ep-intro", "1");
    } catch {
      /* Storage is optional. */
    }
    onComplete();
  }, [onComplete]);
  const dismiss = useCallback(() => {
    setShow(false);
    if (earlyReveal) complete();
  }, [complete, earlyReveal]);

  useEffect(() => {
    let seen = true;
    try {
      seen = Boolean(sessionStorage.getItem("ep-intro"));
    } catch {
      /* Skip when storage is blocked. */
    }
    if (
      reduce ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      seen ||
      (earlyReveal && new URLSearchParams(location.search).has("closing")) ||
      window.location.hash
    ) {
      setShow(false);
      complete();
      return;
    }
    setShow(true);
    const counter = animate(0, 100, {
      duration: 2.2,
      ease: [0.4, 0, 0.2, 1],
      onUpdate: (value) => setProgress(Math.round(value)),
    });
    const timer = window.setTimeout(dismiss, 2850);
    const skip = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" || event.key === "Tab") dismiss();
    };
    window.addEventListener("keydown", skip);
    return () => {
      counter.stop();
      window.clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, [reduce, complete, dismiss]);

  useEffect(() => {
    if (!show) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [show]);

  return (
    <AnimatePresence onExitComplete={complete}>
      {show && !reduce && (
        <motion.div
          className="intro-sheet"
          data-intro
          aria-label="Introduction"
          exit={{ y: "-100%" }}
          transition={{ duration: 0.85, ease: [0.5, 0, 0.1, 1] }}
        >
          <div className="intro-name" aria-label={designer.name}>
            {letters.map((letter, index) => (
              <span key={index} className="intro-letter-mask" aria-hidden="true">
                <motion.span
                  initial={{ y: "110%" }}
                  animate={{ y: 0 }}
                  transition={{
                    delay: 0.15 + index * 0.075,
                    duration: 0.9,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {letter}
                </motion.span>
              </span>
            ))}
          </div>
          <div className="intro-progress" aria-hidden="true">
            <span>{String(progress).padStart(3, "0")}</span>
            <span className="intro-percent">%</span>
          </div>
          <button
            type="button"
            onClick={dismiss}
            className="intro-skip folio-text-link"
          >
            Skip intro ↗
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
