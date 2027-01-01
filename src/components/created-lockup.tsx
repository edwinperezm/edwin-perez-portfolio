"use client";

import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import {
  motion,
  useMotionValue,
  useTransform,
  useMotionValueEvent,
  animate,
  type MotionValue,
} from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import svgPaths from "@/components/created-lockup-paths";

const LockupPlayback = createContext(true);
function useLockupPaused() {
  const reduce = useReducedMotion();
  const playing = useContext(LockupPlayback);
  return reduce || !playing;
}

const springEase = (t: number) =>
  1 - Math.exp(-t * 11.1803) * (Math.cos(t * 0.1581) + 70.7054 * Math.sin(t * 0.1581));

/* One tempo knob for the whole lockup: letters, flag and star all scale
  together, so they stay in sync. */
const TIME = 1;
const DUR = 3.117165 * TIME;
const ROW = 62.608;
const I_STEM = "M0 60.2V0H11.352V60.2H0Z";

const R_REST = 45.02;
const R_LEFT = 18.21;
const R_RIGHT = 26.81;
const D_REST = 49.536;
const D_LEFT = 11.352;
const D_RIGHT = 24.975;
const E_REST = 32;

const OPEN_W = 102;
/* Every row opens by the same amount, so at full stretch the three rows'
  outer edges (C/P/D on the left, E/T/R on the right) still line up. */
const E_EXTRA = OPEN_W - E_REST;
const R_EXTRA = E_EXTRA;
const D_EXTRA = E_EXTRA;

const E_OPEN = 0.19228;
const E_FULL = 0.40818;
const E_HOLD = 0.82948;
const E_SHUT = 0.89264;
const E_EXTRA_FRAMES = [0, 0, E_EXTRA, E_EXTRA, 0, 0];
const E_EXTRA_TIMES = [0, E_OPEN, E_FULL, E_HOLD, E_SHUT, 1];
type LoopEase = Array<typeof springEase | "linear" | number[]>;
const E_EXTRA_EASE: LoopEase = [
  "linear",
  [0.659, -0.01, 0.333, 1.004],
  "linear",
  [0.42, 0, 0.58, 1],
  "linear",
];

const BAR_EASE: Array<typeof springEase | "linear" | number[]> = [
  "linear",
  [0.659, -0.01, 0.333, 1.004],
  "linear",
  [0.42, 0, 0.58, 1],
  "linear",
];
const TOP_W_FRAMES = [32, 32, 102, 102, 32, 32];
const TOP_W_TIMES = [0, 0.23121, 0.33217, 0.82948, 0.89264, 1];
const MID_W_FRAMES = [32, 32, 102, 102, 32, 32];
const MID_W_TIMES = [0, 0.28643, 0.39304, 0.82948, 0.89264, 1];
const BOT_W_FRAMES = [32, 32, 102, 102, 32, 32];
const BOT_W_TIMES = [0, 0.34537, 0.45758, 0.82948, 0.89264, 1];
const REST_RIGHT = 375.007;
const GAP_AT = 2;
const GAP_C = (REST_RIGHT - 318.089 - GAP_AT) / 6;
const GAP_P =
  (REST_RIGHT - (44.032 + 45.058 + 46.184 + D_REST + 47.128 + 47.472 + 46.44)) / 6;
const GAP_D = 9.25;

function useLoopWidth(
  rest: number,
  frames: number[],
  times: number[],
  ease: Array<typeof springEase | "linear" | number[]>,
  delay = 0,
) {
  const reduce = useLockupPaused();
  const w = useMotionValue(rest);

  useEffect(() => {
    if (reduce) {
      w.set(rest);
      return;
    }
    const controls = (
      animate as (
        v: MotionValue<number>,
        keyframes: number[],
        options: Record<string, unknown>,
      ) => { stop: () => void }
    )(w, frames, {
      duration: DUR,
      times,
      ease,
      repeat: 0,
      delay,
    });
    return () => controls.stop();
  }, [reduce, rest, w, frames, times, ease, delay]);

  return w;
}

function useShiftWave(
  kind: "r" | "d" | "e",
  extendDelay: number,
  returnDelay: number,
  delay = 0,
) {
  extendDelay *= TIME;
  returnDelay *= TIME;
  const d = extendDelay / DUR;
  const rd = returnDelay / DUR;
  const waveEase: LoopEase = ["linear", springEase, "linear", springEase, "linear"];

  let frames: number[] = E_EXTRA_FRAMES;
  let times: number[] = E_EXTRA_TIMES;
  let ease: LoopEase = E_EXTRA_EASE;
  let startDelay = extendDelay + delay;

  if (kind === "r") {
    const extendT = 0.3 + d;
    const returnT = 0.7 + rd;
    const extendStart = Math.max(0, extendT - 0.3);
    const returnEnd = Math.min(1, returnT + 0.4);
    frames = [0, 0, R_EXTRA, R_EXTRA, 0, 0];
    times = [0, extendStart, extendT, returnT, returnEnd, 1];
    ease = waveEase;
    startDelay = delay;
  } else if (kind === "d") {
    const waitT = 0.2 + d;
    const extendT = waitT + 0.3;
    const returnT = 0.8 + rd;
    const returnEnd = Math.min(1, returnT + 0.3);
    frames = [0, 0, D_EXTRA, D_EXTRA, 0, 0];
    times = [0, waitT, extendT, returnT, returnEnd, 1];
    ease = waveEase;
    startDelay = delay;
  }

  return useLoopWidth(0, frames, times, ease, startDelay);
}

function mid(h: number) {
  return (ROW - h) / 2;
}

function roundedRect(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  return `M${x + rr} ${y}H${x + w - rr}A${rr} ${rr} 0 0 1 ${x + w} ${y + rr}V${y + h - rr}A${rr} ${rr} 0 0 1 ${x + w - rr} ${y + h}H${x + rr}A${rr} ${rr} 0 0 1 ${x} ${y + h - rr}V${y + rr}A${rr} ${rr} 0 0 1 ${x + rr} ${y}Z`;
}

function LetterO({ x, y }: { x: number; y: number }) {
  const w = 46.184;
  const h = 60.2;
  const t = 10.32;
  const outer = roundedRect(x, y, w, h, 20);
  const inner = roundedRect(x + t, y + t, w - t * 2, h - t * 2, 9.68);
  return <path d={`${outer}${inner}`} fillRule="evenodd" />;
}

function WaveLetterO({
  x,
  y,
  kind,
  extendDelay,
  returnDelay = 0,
  delay = 0,
  sign = 1,
  extent = 0.5,
}: {
  x: number;
  y: number;
  kind: "r" | "d" | "e";
  extendDelay: number;
  returnDelay?: number;
  delay?: number;
  sign?: number;
  extent?: number;
}) {
  const ref = useRef<SVGGElement>(null);
  const shift = useShiftWave(kind, extendDelay, returnDelay, delay);
  const signedShift = useTransform(shift, (v) => sign * v * extent);
  const apply = useCallback(
    (s: number) => {
      ref.current?.setAttribute("transform", `translate(${x + s} ${y})`);
    },
    [x, y],
  );
  useMotionValueEvent(signedShift, "change", apply);
  useEffect(() => {
    apply(signedShift.get());
  }, [signedShift, apply]);
  return (
    <g ref={ref} transform={`translate(${x} ${y})`}>
      <LetterO x={0} y={0} />
    </g>
  );
}

function Letter({ d, x, y = 0 }: { d: string; x: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={d} />
    </g>
  );
}

function ShiftedLetter({
  d,
  x,
  y = 0,
  shift,
}: {
  d: string;
  x: number;
  y?: number;
  shift: MotionValue<number>;
}) {
  const ref = useRef<SVGGElement>(null);
  const apply = useCallback(
    (s: number) => {
      ref.current?.setAttribute("transform", `translate(${x + s} ${y})`);
    },
    [x, y],
  );
  useMotionValueEvent(shift, "change", apply);
  useEffect(() => {
    apply(shift.get());
  }, [shift, apply]);

  return (
    <g ref={ref} transform={`translate(${x} ${y})`}>
      <path d={d} />
    </g>
  );
}

function StaggeredShiftedLetter({
  d,
  x,
  y = 0,
  kind,
  extendDelay,
  returnDelay = 0,
  delay = 0,
  sign = 1,
  extent = 0.5,
}: {
  d: string;
  x: number;
  y?: number;
  kind: "r" | "d" | "e";
  extendDelay: number;
  returnDelay?: number;
  delay?: number;
  sign?: number;
  extent?: number;
}) {
  const shift = useShiftWave(kind, extendDelay, returnDelay, delay);
  const signedShift = useTransform(shift, (v) => sign * v * extent);
  return <ShiftedLetter d={d} x={x} y={y} shift={signedShift} />;
}

function StretchBar({
  x,
  y,
  height,
  width,
}: {
  x: number;
  y: number;
  height: number;
  width: MotionValue<number>;
}) {
  const ref = useRef<SVGRectElement>(null);
  const apply = (w: number) => {
    ref.current?.setAttribute("width", String(Math.max(0, w)));
  };
  useMotionValueEvent(width, "change", apply);
  useEffect(() => {
    apply(width.get());
  }, [width]);

  return <rect ref={ref} x={x} y={y} height={height} width={width.get()} fill="currentColor" />;
}

function OpenR({ x, y, w }: { x: number; y: number; w: MotionValue<number> }) {
  const overlap = 3.5;
  const groupRef = useRef<SVGGElement>(null);
  const rightRef = useRef<SVGGElement>(null);
  const barW = useTransform(w, (v) => v - R_LEFT - R_RIGHT + overlap * 2);
  const barX = R_LEFT - overlap;
  const groupShift = useTransform(w, (v) => x - (v - R_REST) / 2);

  const applyGroup = useCallback(
    (gx: number) => {
      groupRef.current?.setAttribute("transform", `translate(${gx} ${y})`);
    },
    [y],
  );
  useMotionValueEvent(groupShift, "change", applyGroup);
  useEffect(() => {
    applyGroup(groupShift.get());
  }, [groupShift, applyGroup]);

  useMotionValueEvent(w, "change", (v) => {
    rightRef.current?.setAttribute("transform", `translate(${v - R_RIGHT} 0)`);
  });
  useEffect(() => {
    rightRef.current?.setAttribute("transform", `translate(${w.get() - R_RIGHT} 0)`);
  }, [w]);

  return (
    <g ref={groupRef} transform={`translate(${x} ${y})`}>
      <StretchBar x={barX} y={0} height={10.32} width={barW} />
      <StretchBar x={barX} y={27.176} height={10.32} width={barW} />
      <path d={svgPaths.p2b824000} />
      <g ref={rightRef} transform={`translate(${R_LEFT} 0)`}>
        <path d={svgPaths.p1e11c4c0} />
      </g>
    </g>
  );
}

function OpenD({ x, y, w }: { x: number; y: number; w: MotionValue<number> }) {
  const reduce = useLockupPaused();
  const groupRef = useRef<SVGGElement>(null);
  const rightRef = useRef<SVGGElement>(null);
  const overlap = 3.5;
  const barW = useTransform(w, (v) => v - D_LEFT - D_RIGHT + overlap * 2);
  const barX = D_LEFT - overlap;
  const groupShift = useTransform(w, (v) => x - (v - D_REST) / 2);

  const applyGroup = useCallback(
    (gx: number) => {
      groupRef.current?.setAttribute("transform", `translate(${gx} ${y})`);
    },
    [y],
  );
  useMotionValueEvent(groupShift, "change", applyGroup);
  useEffect(() => {
    applyGroup(groupShift.get());
  }, [groupShift, applyGroup]);

  useMotionValueEvent(w, "change", (v) => {
    rightRef.current?.setAttribute("transform", `translate(${v - D_RIGHT} 0)`);
  });
  useEffect(() => {
    rightRef.current?.setAttribute("transform", `translate(${w.get() - D_RIGHT} 0)`);
  }, [w]);

  if (reduce) {
    return <Letter d={svgPaths.pPlainD} x={x} y={y} />;
  }

  return (
    <g ref={groupRef} transform={`translate(${x} ${y})`}>
      <StretchBar x={barX} y={0} height={10.32} width={barW} />
      <StretchBar x={barX} y={49.88} height={10.32} width={barW} />
      <rect x={0} y={0} width={D_LEFT} height={60.2} fill="currentColor" />
      <g ref={rightRef} transform={`translate(${D_REST - D_RIGHT} 0)`}>
        <path d={svgPaths.p3cb33e00} />
      </g>
    </g>
  );
}

function FlagE({ x, y, w, delay = 0 }: { x: number; y: number; w: MotionValue<number>; delay?: number }) {
  const red = "#FF0101";
  const blue = "#00D4FA";
  // Keep the red interval inside the time the stem is fully offstage.
  const stemOut = 0.279;
  const blackAt = 0.78;
  const stripeTimes = [0, stemOut, 0.38, 0.72204, blackAt, 1];
  // Black first, then height and width collapse in the same window.
  const stripeHeight = (start: number, full: number) => ({
    duration: DUR,
    times: [0, start, full, blackAt, E_HOLD, E_SHUT, 1],
    ease: ["linear", [0.5, 0, 0.5, 1], "linear", "linear", "easeOut", "linear"] as never,
    delay,
  });
  const reduce = useLockupPaused();
  const groupRef = useRef<SVGGElement>(null);
  const clipRef = useRef<SVGRectElement>(null);
  const topRef = useRef<SVGRectElement>(null);
  const midRef = useRef<SVGRectElement>(null);
  const botRef = useRef<SVGRectElement>(null);
  const groupShift = useTransform(w, (v) => x - (v - E_REST) / 2);

  const applyGroup = useCallback(
    (gx: number) => {
      groupRef.current?.setAttribute("transform", `translate(${gx} ${y})`);
    },
    [y],
  );

  const topW = useLoopWidth(E_REST, TOP_W_FRAMES, TOP_W_TIMES, BAR_EASE, delay);
  const midW = useLoopWidth(E_REST, MID_W_FRAMES, MID_W_TIMES, BAR_EASE, delay);
  const botW = useLoopWidth(E_REST, BOT_W_FRAMES, BOT_W_TIMES, BAR_EASE, delay);

  useMotionValueEvent(groupShift, "change", applyGroup);
  useEffect(() => {
    applyGroup(groupShift.get());
  }, [groupShift, applyGroup]);

  useMotionValueEvent(w, "change", (v) => clipRef.current?.setAttribute("width", String(v)));
  useMotionValueEvent(topW, "change", (v) => topRef.current?.setAttribute("width", String(v)));
  useMotionValueEvent(midW, "change", (v) => midRef.current?.setAttribute("width", String(v)));
  useMotionValueEvent(botW, "change", (v) => botRef.current?.setAttribute("width", String(v)));
  useEffect(() => {
    clipRef.current?.setAttribute("width", String(w.get()));
    topRef.current?.setAttribute("width", String(topW.get()));
    midRef.current?.setAttribute("width", String(midW.get()));
    botRef.current?.setAttribute("width", String(botW.get()));
  }, [w, topW, midW, botW]);

  return (
    <g ref={groupRef} transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id="flag-e-clip">
          <rect ref={clipRef} x={0} y={0} height={60.2} width={E_REST} />
        </clipPath>
      </defs>
      <g clipPath="url(#flag-e-clip)">
        {!reduce && (
          <motion.rect
            width={OPEN_W}
            height={60.2}
            fill="white"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0, 1, 1, 0, 0] }}
            transition={{ duration: DUR, times: stripeTimes, delay }}
          />
        )}
        <motion.rect
          ref={topRef}
          x={0}
          y={0}
          width={E_REST}
          fill="#0A0A0A"
          initial={{ height: 10.32 }}
          animate={
            reduce
              ? { height: 10.32, fill: "#0A0A0A" }
              : {
                  height: [10.32, 10.32, 12, 12, 12, 10.32, 10.32],
                  fill: ["#0A0A0A", "#0A0A0A", red, red, "#0A0A0A", "#0A0A0A"],
                }
          }
          transition={
            reduce
              ? { duration: 0 }
              : {
                  height: stripeHeight(0.23121, 0.2762),
                  fill: {
                    duration: DUR,
                    times: stripeTimes,
                    ease: ["linear", [0.5, 0, 0.5, 1], "linear", "easeInOut", "linear"] as never,
                    repeat: 0,
                    delay,
                  },
                }
          }
        />
        <motion.rect
          ref={midRef}
          x={0}
          y={24.6826}
          width={E_REST}
          fill="#0A0A0A"
          initial={{ height: 10.32 }}
          animate={
            reduce
              ? { height: 10.32, fill: "#0A0A0A" }
              : {
                  height: [10.32, 10.32, 12, 12, 12, 10.32, 10.32],
                  fill: ["#0A0A0A", "#0A0A0A", red, red, "#0A0A0A", "#0A0A0A"],
                }
          }
          transition={
            reduce
              ? { duration: 0 }
              : {
                  height: stripeHeight(0.28643, 0.3474),
                  fill: {
                    duration: DUR,
                    times: stripeTimes,
                    ease: ["linear", [0.5, 0, 0.5, 1], "linear", "easeInOut", "linear"] as never,
                    repeat: 0,
                    delay,
                  },
                }
          }
        />
        <motion.rect
          ref={botRef}
          x={0}
          y={49.8799}
          width={E_REST}
          fill="#0A0A0A"
          initial={{ height: 10.32 }}
          animate={
            reduce
              ? { height: 10.32, fill: "#0A0A0A" }
              : {
                  height: [10.32, 10.32, 12, 12, 12, 10.32, 10.32],
                  fill: ["#0A0A0A", "#0A0A0A", red, red, "#0A0A0A", "#0A0A0A"],
                }
          }
          transition={
            reduce
              ? { duration: 0 }
              : {
                  height: stripeHeight(0.34537, 0.4082),
                  fill: {
                    duration: DUR,
                    times: stripeTimes,
                    ease: ["linear", [0.5, 0, 0.5, 1], "linear", "easeInOut", "linear"] as never,
                    repeat: 0,
                    delay,
                  },
                }
          }
        />
        <motion.g
          animate={reduce ? { x: 0 } : { x: [0, 0, -30, -30, 0, 0] }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  x: {
                    duration: DUR,
                    times: [0, 0.2, stemOut, blackAt, 0.83, 1],
                    ease: "linear" as never,
                    repeat: 0,
                    delay,
                  },
                }
          }
        >
          <path d={svgPaths.p1ba6c520} />
        </motion.g>
        {!reduce && (
          <>
            <motion.g
              initial={{ x: -30 }}
              animate={{ x: [-30, -30, 0, 0, -50, -50] }}
              transition={{
                x: {
                  duration: DUR,
                  times: [0, stemOut, 0.4634, 0.72204, blackAt, 1],
                  ease: ["linear", springEase, "linear", "easeInOut", "linear"],
                  repeat: 0,
                  delay,
                },
              }}
            >
              <path d={svgPaths.p35c39580} fill={blue} />
            </motion.g>
            <motion.g
              style={{ originX: 0.5, originY: 0.5 }}
              initial={{ opacity: 1, rotate: -200, scale: 1, x: -22.622, y: 22.38 }}
              animate={{
                opacity: [1, 1, 0, 0],
                rotate: [-200, -200, 0, 0],
                scale: [1, 1, 0, 0],
                x: [-22.622, -22.622, 4.378, 4.378],
              }}
              transition={{
                opacity: {
                  duration: DUR,
                  times: [0, 0.68, 0.748, 1],
                  ease: ["linear", "easeIn", "linear"],
                  repeat: 0,
                  delay,
                },
                rotate: {
                  duration: DUR,
                  times: [0, 0.3275, 0.5647, 1],
                  ease: ["linear", springEase, "linear"],
                  repeat: 0,
                  delay,
                },
                scale: {
                  duration: DUR,
                  times: [0, 0.68, 0.748, 1],
                  ease: ["linear", "easeInOut", "linear"],
                  repeat: 0,
                  delay,
                },
                x: {
                  duration: DUR,
                  times: [0, 0.3275, 0.4539, 1],
                  ease: ["linear", springEase, "linear"],
                  repeat: 0,
                  delay,
                },
              }}
            >
              <path d={svgPaths.p244249f2} fill="var(--color-paper)" />
            </motion.g>
          </>
        )}
      </g>
    </g>
  );
}

const CREATIVE_DELAY = 0;
const PRODUCT_DELAY = 0.15 * TIME;
const DESIGNER_DELAY = 0.45 * TIME;

function Mark() {
  const rExtra = useShiftWave("r", 0, 0, CREATIVE_DELAY);
  const dExtra = useShiftWave("d", 0, 0, PRODUCT_DELAY);
  const eExtra = useShiftWave("e", 0, 0, DESIGNER_DELAY);
  const rW = useTransform(rExtra, (e) => R_REST + e);
  const dW = useTransform(dExtra, (e) => D_REST + e);
  const eW = useTransform(eExtra, (e) => E_REST + e);

  const y60 = mid(60.2);
  const y62 = 0;
  const y61 = mid(61.404);

  const r1c = 0;
  const r1r = 47.472 + GAP_C;
  const r1e = r1r + R_REST + GAP_C;
  const r1A = r1e + 32.028 + GAP_C;
  const r1T = r1A + 51.428 + GAP_AT;
  const r1I = r1T + 46.44 + GAP_C;
  const r1V = r1I + 11.352 + GAP_C;
  const r1E2 = r1V + 52.052 + GAP_C;

  const r2p = 0;
  const r2r = 44.032 + GAP_P;
  const r2o = r2r + 45.058 + GAP_P;
  const r2D = r2o + 46.184 + GAP_P;
  const r2U = r2D + D_REST + GAP_P;
  const r2C = r2U + 47.128 + GAP_P;
  const r2T = r2C + 47.472 + GAP_P;

  const r3D = 0;
  const r3E = 49.536 + GAP_D;
  const r3S = r3E + 32.297 + GAP_D;
  const r3I = r3S + 46.44 + GAP_D;
  const r3G = r3I + 11.352 + GAP_D;
  const r3N = r3G + 47.472 + GAP_D;
  const r3F = r3N + 46.268 + GAP_D;
  const r3R = r3F + E_REST + GAP_D;

  const MAX_EXTRA = Math.max(R_EXTRA, D_EXTRA, E_EXTRA);
  const lockupW = REST_RIGHT + MAX_EXTRA;

  return (
    <svg
      viewBox={`-${MAX_EXTRA / 2} 0 ${lockupW} 196`}
      className="h-auto w-full text-ink"
      fill="currentColor"
      overflow="visible"
      aria-hidden
    >
      <g transform="translate(0 0)">
        <StaggeredShiftedLetter
          d={svgPaths.pb100d80}
          x={r1c}
          y={y62}
          kind="r"
          extendDelay={0.08}
          returnDelay={0.08}
          delay={CREATIVE_DELAY}
          sign={-1}
        />
        <OpenR x={r1r} y={y60} w={rW} />
        <StaggeredShiftedLetter
          d={svgPaths.p1f381e40}
          x={r1e}
          y={y60}
          kind="r"
          extendDelay={0.08}
          returnDelay={0.08}
          delay={CREATIVE_DELAY}
        />
        <StaggeredShiftedLetter
          d={svgPaths.pbbe7b00}
          x={r1A}
          y={y60}
          kind="r"
          extendDelay={0.16}
          returnDelay={0.16}
          delay={CREATIVE_DELAY}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p61fbe00}
          x={r1T}
          y={y60}
          kind="r"
          extendDelay={0.24}
          returnDelay={0.24}
          delay={CREATIVE_DELAY}
        />
        <StaggeredShiftedLetter
          d={I_STEM}
          x={r1I}
          y={y60}
          kind="r"
          extendDelay={0.32}
          returnDelay={0.32}
          delay={CREATIVE_DELAY}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p2e315000}
          x={r1V}
          y={y60}
          kind="r"
          extendDelay={0.4}
          returnDelay={0.4}
          delay={CREATIVE_DELAY}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p21753000}
          x={r1E2}
          y={y60}
          kind="r"
          extendDelay={0.48}
          returnDelay={0.48}
          delay={CREATIVE_DELAY}
        />
      </g>

      <g transform="translate(0 65.608)">
        <StaggeredShiftedLetter
          d={svgPaths.p1034b700}
          x={r2p}
          y={y60}
          kind="d"
          extendDelay={0.24}
          returnDelay={0.24}
          delay={PRODUCT_DELAY}
          sign={-1}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p2c160b00}
          x={r2r}
          y={y60}
          kind="d"
          extendDelay={0.16}
          returnDelay={0.16}
          delay={PRODUCT_DELAY}
          sign={-1}
        />
        <WaveLetterO
          x={r2o}
          y={y60}
          kind="d"
          extendDelay={0.08}
          returnDelay={0.08}
          delay={PRODUCT_DELAY}
          sign={-1}
        />
        <OpenD x={r2D} y={y60} w={dW} />
        <StaggeredShiftedLetter
          d={svgPaths.p2a11d5c0}
          x={r2U}
          y={y61}
          kind="d"
          extendDelay={0.08}
          returnDelay={0.08}
          delay={PRODUCT_DELAY}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p1c00bf0}
          x={r2C}
          y={y62}
          kind="d"
          extendDelay={0.16}
          returnDelay={0.16}
          delay={PRODUCT_DELAY}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p61fbe00}
          x={r2T}
          y={y60}
          kind="d"
          extendDelay={0.24}
          returnDelay={0.24}
          delay={PRODUCT_DELAY}
        />
      </g>

      <g transform="translate(0 131.216)">
        <StaggeredShiftedLetter
          d={svgPaths.pPlainD}
          x={r3D}
          y={y60}
          kind="e"
          extendDelay={0.48}
          delay={DESIGNER_DELAY}
          sign={-1}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p21753000}
          x={r3E}
          y={y60}
          kind="e"
          extendDelay={0.4}
          delay={DESIGNER_DELAY}
          sign={-1}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p3df52540}
          x={r3S}
          y={y62}
          kind="e"
          extendDelay={0.32}
          delay={DESIGNER_DELAY}
          sign={-1}
        />
        <StaggeredShiftedLetter
          d={I_STEM}
          x={r3I}
          y={y60}
          kind="e"
          extendDelay={0.24}
          delay={DESIGNER_DELAY}
          sign={-1}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p18014900}
          x={r3G}
          y={y62}
          kind="e"
          extendDelay={0.16}
          delay={DESIGNER_DELAY}
          sign={-1}
        />
        <StaggeredShiftedLetter
          d={svgPaths.p12c49900}
          x={r3N}
          y={y60}
          kind="e"
          extendDelay={0.08}
          delay={DESIGNER_DELAY}
          sign={-1}
        />
        <FlagE x={r3F} y={mid(60)} w={eW} delay={DESIGNER_DELAY} />
        <StaggeredShiftedLetter
          d={svgPaths.p1c492a00}
          x={r3R}
          y={y60}
          kind="e"
          extendDelay={0.08}
          delay={DESIGNER_DELAY}
        />
      </g>
    </svg>
  );
}

export function CreatedLockup({ playing = true }: { playing?: boolean; v2?: boolean }) {
  return (
    <div
      className="mx-auto w-full"
      role="img"
      aria-label="Creative product designer"
      data-playing={playing || undefined}
    >
      <LockupPlayback value={playing}><Mark /></LockupPlayback>
    </div>
  );
}
