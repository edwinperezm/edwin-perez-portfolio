"use client";

import { usePortfolioPaths } from "@/lib/portfolio-paths";
import { MaskedLines } from "@/components/v2/masked-lines";
import { useRef, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { motion, useMotionValue, useScroll, useTransform, type MotionValue } from "motion/react";
import { useMediaQuery } from "@/lib/use-media-query";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const practice = [
  {
    title: "Product",
    headline: "Make the complex feel simple.",
    body: "Find the right problem. Map the flow. Prototype an experience people can move through with confidence.",
    example: "ChatSimpli, from original concept to functional POC.",
    slug: "chatsimpli",
    link: "Explore ChatSimpli",
  },
  {
    title: "Systems",
    headline: "One language. Every screen.",
    body: "Connect typography, components, and responsive behavior so the product feels like one considered whole.",
    example: "One design system across 50+ PDF editor modules.",
    slug: "pdf-editor",
    link: "Explore PDF Editor",
  },
  {
    title: "Delivery",
    headline: "Designed to leave Figma.",
    body: "Work with engineering, test the details, and carry the intent all the way into the build.",
    example: "QuickWerx, from brand identity to a live platform.",
    slug: "quickwerx",
    link: "Explore QuickWerx",
  },
] as const;

type Peel = {
  titleY: MotionValue<number>;
  titleRotateX: MotionValue<number>;
  contentY: MotionValue<number>;
  contentRotateX: MotionValue<number>;
};

const stages = ["Problem", "Flow", "System", "Launch"] as const;

function PracticeSpecimenV3({ index, draw }: { index: number; draw?: MotionValue<number> }) {
  const complete = useMotionValue(1);
  const progress = draw ?? complete;
  const x = useTransform(progress, [0, 1], [0, 182]);
  const firstY = useTransform(progress, [0, 0.4], [-14, 0]);
  const middleY = useTransform(progress, [0.2, 0.65], [14, 0]);
  const lastY = useTransform(progress, [0.45, 0.9], [-14, 0]);
  const check = useTransform(progress, [0.45, 0.85], [0, 1]);

  return (
    <div className="practice-specimen v3-specimen" aria-hidden="true">
      <span>{stages[index]}</span>
      <div className="v3-spec-bridge">
        <svg viewBox="0 0 220 52" fill="none" stroke="currentColor" strokeWidth={2}>
          <path d="M8 26H212" opacity={0.35} />
          <motion.path d="M8 26H212" style={{ pathLength: progress }} />
          <path d="M203 17L212 26L203 35" />
          {index === 0 ? (
            <>
              <path d="M8 7C52 7 56 26 100 26M8 45C52 45 56 26 100 26" opacity={0.7} />
              <motion.rect x={2} y={20} width={12} height={12} fill="var(--color-ink)" stroke="none" style={{ x }} />
            </>
          ) : index === 1 ? (
            <g stroke="var(--color-folio-sheet)" strokeOpacity={0.3} strokeWidth={1}>
              <motion.rect x={54} y={18} width={16} height={16} fill="var(--color-folio-sheet)" style={{ y: firstY }} />
              <motion.rect x={102} y={18} width={16} height={16} fill="var(--color-muted)" style={{ y: middleY }} />
              <motion.rect x={150} y={18} width={16} height={16} fill="currentColor" style={{ y: lastY }} />
            </g>
          ) : (
            <>
              <circle cx={110} cy={26} r={19} fill="currentColor" />
              <motion.path
                d="M101 26L107 32L119 20"
                stroke="var(--color-folio-sheet)"
                strokeWidth={3}
                style={{ pathLength: check }}
              />
            </>
          )}
        </svg>
      </div>
      <span className="v3-spec-to">
        {stages[index + 1]}<span>.</span>
      </span>
    </div>
  );
}

function PracticeCardContent({
  item,
  index,
  v2,
  v3,
  peel,
  draw,
}: {
  item: (typeof practice)[number];
  index: number;
  v2: boolean;
  v3?: boolean;
  peel?: Peel;
  draw?: MotionValue<number>;
}) {
  const paths = usePortfolioPaths();
  return (
    <>
      <motion.div
        className="practice-peel-title"
        style={peel ? { y: peel.titleY, rotateX: peel.titleRotateX } : undefined}
      >
        <p className="practice-discipline">{item.title}</p>
        <h3 id={`practice-${item.slug}`}>{item.headline}</h3>
      </motion.div>
      <motion.div
        className="practice-peel-content"
        style={peel ? { y: peel.contentY, rotateX: peel.contentRotateX } : undefined}
      >
        <p className="practice-description">{item.body}</p>
      {v2 ? (
        <PracticeSpecimenV3 index={index} draw={draw} />
      ) : (
        <div className={`practice-specimen practice-specimen-${index}`} aria-hidden="true">
          {index === 0 ? (
            <>
              <span>Why?</span>
              <ArrowRight strokeWidth={1} />
              <span>What if.</span>
            </>
          ) : index === 1 ? (
            <>
              <span className="specimen-type">Aa</span>
              <span className="specimen-swatches">
                <i />
                <i />
                <i />
              </span>
              <span className="specimen-rule" />
            </>
          ) : (
            <>
              <span>Design</span>
              <span className="specimen-check">
                <Check strokeWidth={1.5} />
              </span>
              <span>Build</span>
            </>
          )}
        </div>
      )}
        <div className="practice-evidence">
          <p>{item.example}</p>
          <Link to={paths.project} params={{ slug: item.slug }} className="folio-text-link">
            {item.link} <ArrowUpRight size={20} aria-hidden />
          </Link>
        </div>
      </motion.div>
    </>
  );
}

function PracticeSheet({
  item,
  index,
  v2,
  v3,
}: {
  item: (typeof practice)[number];
  index: number;
  v2: boolean;
  v3?: boolean;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 30%"] });
  const y = useTransform(scrollYProgress, [0, 1], [32, 0]);

  return (
    <motion.article
      ref={ref}
      className={`practice-sheet practice-sheet-${index}`}
      style={{ "--sheet-order": index } as CSSProperties}
      aria-labelledby={`practice-${item.slug}`}
    >
      <motion.div style={reduce ? undefined : { y }}>
        <PracticeCardContent
          item={item}
          index={index}
          v2={v2}
          v3={v3}
          draw={reduce ? undefined : scrollYProgress}
        />
      </motion.div>
    </motion.article>
  );
}

/* --------------------------------------------------------------------------
   V2 deck — reverse-engineered from brandappart.com's tiles stack.
   The recipe, measured from the live site:
   - perspective: 288px on the stage — an extremely close vanishing point,
     so a mere 15deg of rotateX reads as a panel folding back to horizontal
   - waiting cards fan ~10% down in Y and ~-30px back in Z per depth slot,
     gliding continuously forward as their turn approaches
   - the exiting card travels up and fully off-screen while rotating to
     15deg — a garage door panel rolling up along its ceiling tracks
   - inner content peels harder than the card itself (up to 40deg plus a
     small extra upward slide), so the face of the card appears to detach
   Everything is scrub-linked to scroll and fully reversible.
-------------------------------------------------------------------------- */

function DeckCard({
  item,
  index,
  count,
  v2,
  v3,
  progress,
}: {
  item: (typeof practice)[number];
  index: number;
  count: number;
  v2: boolean;
  v3?: boolean;
  progress: MotionValue<number>;
}) {
  const isLast = index === count - 1;
  // One beat to draw the diagram and two to roll up the door. The last sheet only draws.
  const stride = 3;
  const beat = 1 / ((count - 1) * stride + 1);
  const arrival = index * stride * beat;
  const start = isLast ? arrival : arrival + beat;
  const end = isLast ? 1 : (index + 1) * stride * beat;
  const draw = useTransform(progress, [arrival, arrival + beat * 0.85], [0, 1]);

  /* Fan slot: each waiting card sits one step down/back per depth. */
  const fanZ = -index * 30;
  const y = useTransform(progress, (p) => {
    if (p < arrival) return `${index * 10 * (1 - p / arrival)}%`;
    if (isLast || p <= start) return "0%";
    return `${-135 * Math.min(1, (p - start) / (end - start))}%`;
  });
  const z = useTransform(
    progress,
    index === 0 ? [0, 1] : [0, arrival],
    index === 0 ? [0, 0] : [fanZ, 0],
  );
  /* Freshly re-measured on brandappart.com: the panel's own rotateX grows
     linearly with the ENTIRE exit travel (about 1deg per 60px of upward
     travel, maxing at 15deg exactly as the panel finishes rolling out).
     Front-loading it makes the rotating panel intersect the rising card
     behind it in the shared 3D space — ugly occlusion artifacts. */
  const rotateX = useTransform(progress, [start, end], [0, isLast ? 0 : 15]);

  /* The peel is what actually reads as the garage door: the inner zones
     rotate to 40deg — much harder than the panel — and complete their fold
     EARLY, inside the first ~65% of the exit, then hold. So while the
     panel is still half on screen its surface has already peeled away,
     and what remains rising is the empty shell rolling up the tracks.
     The title slides up twice as far as the content, so the surface
     appears to detach zone by zone — the signature move. */
  const peelEnd = start + (end - start) * 0.65;
  const titleRotateX = useTransform(progress, [start, peelEnd, end], [0, isLast ? 0 : 40, isLast ? 0 : 40]);
  const titleY = useTransform(progress, [start, peelEnd, end], [0, isLast ? 0 : -110, isLast ? 0 : -110]);
  const contentRotateX = useTransform(progress, [start, peelEnd, end], [0, isLast ? 0 : 40, isLast ? 0 : 40]);
  const contentY = useTransform(progress, [start, peelEnd, end], [0, isLast ? 0 : -55, isLast ? 0 : -55]);

  return (
    <motion.article
      className={`practice-sheet practice-sheet-${index} practice-deck-card`}
      style={{ y, z, rotateX, zIndex: count - index }}
      aria-labelledby={`practice-${item.slug}`}
    >
      <div className="practice-deck-inner">
        <PracticeCardContent
          item={item}
          index={index}
          v2={v2}
          v3={v3}
          draw={draw}
          peel={{ titleY, titleRotateX, contentY, contentRotateX }}
        />
      </div>
    </motion.article>
  );
}

function PracticeDeckV2({ v2, v3 }: { v2: boolean; v3?: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: scrollRef,
    offset: ["start start", "end end"],
  });

  return (
    <div
      className="practice-deck-scroll"
      ref={scrollRef}
      style={{ height: `${(practice.length + 1) * 100}svh` }}
    >
      <div className="practice-deck-pin">
        <div className="practice-deck-stage">
          {practice.map((item, index) => (
            <DeckCard
              key={item.slug}
              item={item}
              index={index}
              count={practice.length}
              v2={v2}
              v3={v3}
              progress={scrollYProgress}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function PracticeStack({ v2 = false, v3 = false }: { v2?: boolean; v3?: boolean } = {}) {
  const reduce = useReducedMotion();
  const shortViewport = useMediaQuery("(max-height: 639px)");
  const useDeck = v2 && !reduce && !shortViewport;

  return (
    <section id="practice" className="practice-section relative" aria-labelledby="practice-heading">
      <div className="folio-shell practice-layout relative">
        <div className="practice-lead">
          <h2 id="practice-heading">
            {v2 ? <MaskedLines
              lines={["Good ideas.", "Better", <>execution<span>.</span></>]}
            /> : <>Good ideas. <br /><span>Better <br />execution.</span></>}
          </h2>
          <p>From the first question to the final build.</p>
          <a href="#contact" className="folio-text-link">
            Let’s work together <ArrowUpRight size={20} aria-hidden />
          </a>
        </div>
        {useDeck ? (
          <div className="practice-stack practice-stack-deck">
            <PracticeDeckV2 v2={v2} v3={v3} />
          </div>
        ) : (
          <div className="practice-stack">
            {practice.map((item, index) => (
              <PracticeSheet key={item.slug} item={item} index={index} v2={v2} v3={v3} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
