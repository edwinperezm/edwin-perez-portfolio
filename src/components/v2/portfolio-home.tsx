"use client";

import { usePortfolioPaths } from "@/lib/portfolio-paths";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useTransform } from "motion/react";
import { isAutoScrolling, scrollToY, sectionY } from "@/lib/smooth-scroll";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useMediaQuery } from "@/lib/use-media-query";
import { CinematicChrome } from "@/components/cinematic-chrome";
import { CreatedLockup } from "@/components/created-lockup";
import { FlyingRail } from "@/components/flying-rail";
import { SiteHeader } from "@/components/site-header";
import { AboutProfile } from "@/components/v2/about-profile";
import { ContactLetter } from "@/components/v2/contact-letter";
import { Cursor } from "@/components/v2/cursor";
import { Boxes, portfolioGrid } from "@/components/ui/boxes";
import { IntroSequence } from "@/components/v2/intro-sequence";
import { HeroDock } from "@/components/v2/hero-dock";
import { PracticeStack } from "@/components/v2/practice-stack";
import { WorkCarousel } from "@/components/v2/work-carousel";
import { cn } from "@/lib/utils";

const boxColors = ["#EBEBEB", "#D9D9D9"] as const;

/** Shared landing. v2 = the dedicated /v2 build: cleaner field, earlier
  identity, v2-linked navigation and cursor that hides over inputs. */
export function PortfolioHome({ v2 = false, v3 = false }: { v2?: boolean; v3?: boolean } = {}) {
  const paths = usePortfolioPaths();
  const reduce = useReducedMotion();
  const desktop = useMediaQuery("(min-width: 768px)");
  const lockupRef = useRef<HTMLDivElement>(null);
  const flight = useMotionValue(0);
  const ctaOpacity = useTransform(flight, [0.15, 0.5], [1, 0]);
  const ctaY = useTransform(flight, [0.15, 0.5], [0, -16]);
  const cueOpacity = useTransform(flight, [0, 0.15], [1, 0]);
  const subOpacity = useTransform(flight, [0.2, 0.55], [1, 0]);
  const haloOpacity = useTransform(flight, [0, 0.8], [1, 0]);

  const [heroReady, setHeroReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [cycle, setCycle] = useState(0);
  const revealHero = useCallback(() => {
    setHeroReady(true);
    setPlaying(true);
  }, []);

  useEffect(() => {
    if (reduce) return;
    let timer = 0;
    const onScroll = () => {
      window.clearTimeout(timer);
      if (window.scrollY <= 24) {
        timer = window.setTimeout(() => setCycle((c) => c + 1), 5000);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduce]);

  useEffect(() => {
    if (v2) return;
    const mq = window.matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)");
    let lastY = window.scrollY;
    let idle = 0;
    const zone = () => {
      const workTop = sectionY("work");
      if (workTop === null) return null;
      return { dockY: window.innerHeight * (v2 ? 0.55 : 0.85), workTop };
    };
    const glide = (to: number) => {
      window.clearTimeout(idle);
      void scrollToY(to, { lock: true }).then(() => {
        lastY = window.scrollY;
      });
    };
    const onScroll = () => {
      const y = window.scrollY;
      const down = y > lastY;
      lastY = y;
      window.clearTimeout(idle);
      if (isAutoScrolling() || !mq.matches) return;
      const z = zone();
      if (!z) return;
      if (y < z.workTop - 2) {
        if (down && y >= z.dockY - 2) return glide(z.workTop);
        if (!down && y > z.dockY + 2) return glide(0);
      }
      idle = window.setTimeout(() => {
        const zz = zone();
        const yy = window.scrollY;
        if (!zz || isAutoScrolling() || yy >= zz.workTop - 2) return;
        if (yy >= zz.dockY * 0.7) glide(zz.workTop);
      }, 220);
    };
    const onAutoEnd = () => {
      lastY = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("autoscroll:end", onAutoEnd);
    return () => {
      window.clearTimeout(idle);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("autoscroll:end", onAutoEnd);
    };
  }, [v2]);

  const intro = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: heroReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 },
          transition: {
            delay: heroReady ? delay : 0,
            duration: v2 ? 0.48 : 0.7,
            ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
          },
        };

  return (
    <div
      className={cn(
        !v3 && "v2-cursor",
        "folio-home relative min-h-screen bg-bg text-fg",
        v2 && "v2-scope",
        v3 && "v3-scope",
      )}
      data-hero-ready={heroReady}
    >
      <a
        href="#work"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-90 focus:bg-fg focus:px-4 focus:py-2 focus:text-sm focus:text-bg"
      >
        Skip to work
      </a>
      <Boxes
        closing={v2}
        activity={v2 ? 0.16 : 0.35}
        colors={boxColors}
        fade="none"
        grain={0.58}
        lift={v2 ? 0.45 : 0.9}
        {...portfolioGrid}
        shade={v2 ? 0.32 : 0.51}
        tint={2}
      />
      <SiteHeader home={paths.home} />
      <IntroSequence onComplete={revealHero} earlyReveal={v2} />
      <div className="relative">
        <div id="hero-pin" className="hero-pin">
          <motion.section
            id="top"
            className="hero-stage relative z-10 flex h-svh flex-col items-center justify-center px-5 text-center sm:px-8"
            style={{ "--hero-halo": haloOpacity } as React.CSSProperties}
          >
            <h1 className="sr-only">Creative product designer — Edwin Pérez</h1>
            <div
              ref={lockupRef}
              className="relative mx-auto w-full max-w-[min(72rem,122svh)] md:w-[94%] md:max-w-[min(72rem,122svh,100%-18rem)]"
            >
              <CreatedLockup key={cycle} playing={playing} v2={v2} />
            </div>
            {v2 && desktop && !reduce ? (
              <HeroDock heroReady={heroReady} />
            ) : (
              <>
                <motion.div
                  className="relative mt-6 flex flex-wrap items-center justify-center gap-3 md:mt-8"
                  style={reduce ? undefined : { opacity: ctaOpacity, y: ctaY }}
                >
                  <motion.a href="#work" className="cta cta-outline w-fit" {...intro(v2 ? 0.08 : 0.3)}>
                    View work
                  </motion.a>
                  <motion.a href="#contact" className="cta w-fit" {...intro(v2 ? 0.16 : 0.45)}>
                    Let’s talk
                    <span data-arrow aria-hidden="true">
                      →
                    </span>
                  </motion.a>
                </motion.div>
                {!v2 && (
                  <motion.div style={reduce ? undefined : { opacity: subOpacity }}>
                    <motion.p
                      className="relative mt-5 max-w-xl text-base leading-relaxed text-muted"
                      {...intro(v2 ? 0.24 : 0.85)}
                    >
                      Edwin Pérez · Product Designer · Puerto Rico
                    </motion.p>
                  </motion.div>
                )}
              </>
            )}
            <motion.div
              aria-hidden="true"
              className="hero-scroll-cue pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2"
              style={reduce ? { opacity: 0 } : { opacity: cueOpacity }}
            >
              <motion.span
                className="block h-8 w-px origin-top bg-muted"
                animate={reduce ? undefined : { scaleY: [0, 1] }}
                transition={{
                  duration: 1.2,
                  ease: "easeInOut",
                  repeat: Number.POSITIVE_INFINITY,
                  repeatType: "mirror",
                }}
              />
            </motion.div>
          </motion.section>
        </div>
        <main id="main" className="relative -mt-px md:pr-36 md:pl-14">
          <WorkCarousel v2={v2} />
          <AboutProfile v2={v2} />
          <PracticeStack v2={v2} v3={v3} />
        </main>
      </div>
      <div className="relative md:pr-36 md:pl-14">
        <ContactLetter v2={v2} />
      </div>
      <FlyingRail lockupRef={lockupRef} flight={flight} lowercase={v2} />
      {!v3 && <Cursor hideOverInputs={v2} />}
      <CinematicChrome hideBar={v3} />
    </div>
  );
}
