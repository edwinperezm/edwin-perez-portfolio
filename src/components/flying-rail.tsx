"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { type MotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { useMediaQuery } from "@/lib/use-media-query";
import svgPaths from "./created-lockup-paths";

const WORDS = ["CREATIVE", "PRODUCT", "DESIGNER"];

/* Docked glyphs are static paths in a fixed overlay, so the rail can't
  jitter with page scroll or with the live morph. The three morphing
  letters (open R, open D, flag E) dock as their normal letterform. */
const MORPH_DOCK: Record<number, string> = {
  1: svgPaths.p2c160b00,
  11: svgPaths.pPlainD,
  21: svgPaths.p21753000,
};
/* One px-per-unit for every rail glyph (cap height 60.2u → GLYPH_H px),
  so letters keep their natural relative sizes like a typeset line. */
const RAIL_SCALE = 8.5 / 60.2;
/* Scroll-wheel ticks jump scrollY in big steps; the flight eases toward
  the scroll target with this time constant so letters glide. */
const SMOOTH_MS = 90;

const RAIL_W = 56;
const GLYPH_H = 8.5;
const TRACKING = 3;
const WORD_GAP = 8;
const GLYPH_DUR = 110;
const FLIGHT_SPAN = 390;
const GLYPH_FRAC = GLYPH_DUR / FLIGHT_SPAN;

type Glyph = { ch: string; word: number; flat: number; li: number };

const GLYPHS: Glyph[] = (() => {
  const out: Glyph[] = [];
  let flat = 0;
  WORDS.forEach((w, wi) => {
    w.split("").forEach((ch) =>
      out.push({ ch, word: wi, flat: flat++, li: out.length }),
    );
    if (wi < WORDS.length - 1) flat++;
  });
  return out;
})();
const SLOTS = 25;

type Placement = {
  /* The letter's row-origin in document px (where local (0,0) sits), its
    local bbox center in user units, plus rail target and stagger window. */
  ox: number;
  oy: number;
  cx: number;
  cy: number;
  ex: number;
  ey: number;
  s: number;
  e: number;
};

type RailGlyph = { li: number; d: string; rule?: string; x: number; y: number };

function collectLetters(root: HTMLElement | null): SVGGElement[] {
  const svg = root?.querySelector("svg");
  if (!svg) return [];
  return Array.from(svg.children)
    .filter((c): c is SVGGElement => c.tagName === "g")
    .flatMap((row) =>
      Array.from(row.children).filter(
        (c): c is SVGGElement => c.tagName === "g" || c.tagName === "path",
      ),
    );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeIO = (p: number) =>
  p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function FlyingRail({
  lockupRef,
  flight,
  lowercase = false,
}: {
  lockupRef: RefObject<HTMLDivElement | null>;
  flight: MotionValue<number>;
  lowercase?: boolean;
}) {
  const reduce = useReducedMotion();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const placements = useRef<Placement[]>([]);
  const srcEls = useRef<SVGGElement[]>([]);
  const uPerPx = useRef(1);
  const measureRef = useRef<() => void>(() => {});
  const roleRef = useRef<HTMLParagraphElement>(null);
  const baselineShift = useRef<number[]>([]);
  const staticRefs = useRef(new Map<number, SVGPathElement>());
  const [rail, setRail] = useState<RailGlyph[]>([]);
  const anyActive = useRef(false);
  const originBase = useRef(0);

  const render = (f: number, replacement: number) => {
    /* Re-collect every render — remounting the lockup (animation restart)
      swaps the letter nodes, so cached element refs can go stale. */
    const els = collectLetters(lockupRef.current);
    srcEls.current = els;
    /* Where the letters' origin sits in the viewport right now — read live
      from the lockup, so it holds whether the hero is pinned or scrolling. */
    const lockTop = lockupRef.current?.getBoundingClientRect().top ?? 0;
    const scroll = originBase.current - lockTop;
    const u = uPerPx.current;
    const pxPerU = 1 / u;
    const kEnd = RAIL_SCALE * u;
    let active = false;

    /* Pass 1 — reads only (getBBox / attr matrix), so the style writes in
      pass 2 never force a layout per letter. */
    const reads = GLYPHS.map((g) => {
      const p = placements.current[g.li];
      const src = els[g.li];
      if (!p || !src) return null;
      const raw = clamp01((f - p.s) / (p.e - p.s));
      if (raw <= 0 || raw >= 1) return { p, src, raw, bx: 0, by: 0, acx: 0, acy: 0 };
      let bx = p.cx, by = p.cy;
      try {
        const b = src.getBBox();
        if (b.width > 0 && b.height > 0) {
          bx = b.x + b.width / 2;
          by = b.y + b.height / 2;
        }
      } catch {
        /* ignore */
      }
      const tm = src.transform?.baseVal?.consolidate()?.matrix;
      const acx = tm ? tm.a * bx + tm.c * by + tm.e : bx;
      const acy = tm ? tm.b * bx + tm.d * by + tm.f : by;
      return { p, src, raw, bx, by, acx, acy };
    });

    // Close up the remaining capitals by the space reclaimed at the moving
    // boundary, without compressing or stretching the original letterforms.
    const boundary = Math.max(0, Math.min(GLYPHS.length - 1, replacement * (GLYPHS.length + 5) - 3));
    const shift = lerp(
      baselineShift.current[Math.floor(boundary)] ?? 0,
      baselineShift.current[Math.ceil(boundary)] ?? 0,
      boundary % 1,
    );
    /* Pass 2 — writes. */
    reads.forEach((r, li) => {
      if (!r) return;
      const { p, src, raw, bx, by, acx, acy } = r;
      const staticEl = staticRefs.current.get(li);
      const letter = roleRef.current?.children[li] as HTMLElement | undefined;
      // Start at the name and move up the rail. The two faces travel in the
      // same direction, one leaving through the viewport edge as the next arrives.
      const push = easeIO(clamp01((replacement * (GLYPHS.length + 5) - li) / 6));
      if (letter) {
        letter.style.opacity = String(push);
        letter.style.transform = `translateY(${30 * (1 - push)}px)`;
      }
      if (raw <= 0) {
        if (src.style.translate) {
          src.style.translate = "";
          src.style.rotate = "";
          src.style.scale = "";
          src.style.pointerEvents = "";
          src.style.opacity = "";
        }
        if (staticEl) staticEl.style.opacity = "0";
        return;
      }
      active = true;
      if (raw >= 1) {
        /* Docked: the static rail glyph takes over completely. */
        src.style.opacity = "0";
        if (staticEl) {
          if (lowercase) staticEl.style.translate = `${-36 * push}px ${shift}px`;
          staticEl.style.opacity = String(1 - push);
        }
        return;
      }
      const g = GLYPHS[li];
      const t = easeIO(raw);
      const arcX = 24 + (g.li % 5) * 10;
      const arcY = 60 * (0.35 + ((g.li * 7) % 5) / 5);
      const arc = Math.sin(Math.PI * raw);
      const rot = -90 * clamp01((raw - 0.55) / 0.45);
      /* The letter flies itself: translate/rotate/scale compose on top of
        the element's own transform attribute (like a parent div carrying
        it), so the morph/wave keeps animating underneath the flight.
        final center = fill-box center + translate + k·R(attrShift). */
      const k = lerp(1, kEnd, easeIO(clamp01(raw / 0.32)));
      const x = lerp(p.ox + acx * pxPerU, p.ex, t) - arcX * arc;
      const y = lerp(p.oy - scroll + acy * pxPerU, p.ey, t) - arcY * arc;
      const rad = (rot * Math.PI) / 180;
      const shx = k * ((acx - bx) * Math.cos(rad) - (acy - by) * Math.sin(rad));
      const shy = k * ((acx - bx) * Math.sin(rad) + (acy - by) * Math.cos(rad));
      src.style.pointerEvents = "none";
      src.style.transformBox = "fill-box";
      src.style.transformOrigin = "center";
      src.style.translate = `${(x - p.ox) * u - bx - shx}px ${(y + scroll - p.oy) * u - by - shy}px`;
      src.style.rotate = `${rot}deg`;
      src.style.scale = `${k}`;
      src.style.opacity = "";
      if (staticEl) staticEl.style.opacity = "0";
    });
    anyActive.current = active;
  };
  const renderRef = useRef(render);
  renderRef.current = render;

  useEffect(() => {
    const measure = () => {
      const root = lockupRef.current;
      if (!root || !isDesktop) return;
      const els = collectLetters(root);
      if (els.length !== GLYPHS.length) return;

      srcEls.current = els;
      const vh = window.innerHeight;
      const svg = root.querySelector("svg");
      if (svg) {
        const sr = svg.getBoundingClientRect();
        if (sr.width) uPerPx.current = svg.viewBox.baseVal.width / sr.width;
      }

      const advances: number[] = [];
      for (let slot = 0; slot < SLOTS; slot++) {
        const g = GLYPHS.find((x) => x.flat === slot);
        advances.push(g ? GLYPH_H + TRACKING : WORD_GAP);
      }
      const totalH = advances.reduce((a, c) => a + c, 0);
      let cursor = roleRef.current?.getBoundingClientRect().bottom ?? vh * 0.44 + totalH / 2;
      const endY: number[] = [];
      for (let slot = 0; slot < SLOTS; slot++) {
        endY.push(cursor - advances[slot] / 2);
        cursor -= advances[slot];
      }
      const role = roleRef.current;
      if (role) {
        const bottom = role.getBoundingClientRect().bottom;
        baselineShift.current = GLYPHS.map(({ li, flat }) => {
          const letter = role.children[li] as HTMLElement;
          return li ? bottom - letter.offsetLeft - letter.offsetWidth / 2 - endY[flat] : 0;
        });
      }

      /* Measure with any flight styles cleared, so rest geometry is real. */
      const saved = els.map((el) => [el.style.translate, el.style.rotate, el.style.scale]);
      els.forEach((el) => {
        el.style.translate = "";
        el.style.rotate = "";
        el.style.scale = "";
      });
      const pxPerU = 1 / uPerPx.current;
      const scrollY = window.scrollY;
      originBase.current = root.getBoundingClientRect().top + scrollY;
      placements.current = GLYPHS.map((g) => {
        const el = els[g.li];
        const r = el.getBoundingClientRect();
        let b = { x: 0, y: 0, width: 0, height: 0 };
        try {
          b = el.getBBox();
        } catch {
          /* ignore */
        }
        const tm = el.transform?.baseVal?.consolidate()?.matrix;
        const cx = b.x + b.width / 2;
        const cy = b.y + b.height / 2;
        const attrCx = tm ? tm.a * cx + tm.c * cy + tm.e : cx;
        const attrCy = tm ? tm.b * cx + tm.d * cy + tm.f : cy;
        const s = (g.flat / SLOTS) * (1 - GLYPH_FRAC);
        return {
          ox: r.x + r.width / 2 - attrCx * pxPerU,
          oy: r.y + r.height / 2 + scrollY - attrCy * pxPerU,
          cx,
          cy,
          ex: RAIL_W / 2,
          ey: endY[g.flat],
          s,
          e: s + GLYPH_FRAC,
        };
      });
      els.forEach((el, i) => {
        [el.style.translate, el.style.rotate, el.style.scale] = saved[i];
      });

      setRail(
        GLYPHS.map((g) => {
          const el = els[g.li];
          const path = el.tagName === "path" ? (el as unknown as SVGPathElement) : el.querySelector("path");
          return {
            li: g.li,
            d: MORPH_DOCK[g.li] ?? path?.getAttribute("d") ?? "",
            rule: MORPH_DOCK[g.li] ? undefined : path?.getAttribute("fill-rule") ?? undefined,
            x: RAIL_W / 2,
            y: endY[g.flat],
          };
        }),
      );
    };
    measureRef.current = measure;

    /* Retry until the lockup letters exist — the intro sheet finishes at
      different times, and the first scroll can land before any fixed delay
      would have measured anything. */
    const iv = window.setInterval(() => {
      measure();
      if (placements.current.length) window.clearInterval(iv);
    }, 250);
    const t = setTimeout(() => {
      window.clearInterval(iv);
      measure();
    }, 12000);
    const onResize = () => measure();
    const observer = new ResizeObserver(measure);
    if (roleRef.current) observer.observe(roleRef.current);
    window.addEventListener("resize", onResize);
    return () => {
      observer.disconnect();
      clearTimeout(t);
      window.clearInterval(iv);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lockupRef, isDesktop, lowercase, reduce]);

  useEffect(() => {
    if (!isDesktop || reduce) return;

    /* Flight follows scroll (fully docked at ~85% of the first viewport),
      eased per frame so discrete wheel ticks glide instead of jumping.
      The rAF loop also re-anchors in-flight letters every frame, because
      the lockup morph mutates their transform attribute continuously. */
    /* V2 compresses the flight into 55svh as Work rises into view. */
    const span = document.querySelector(".v2-scope") ? 0.55 : 0.85;
    const brand = lockupRef.current?.closest(".v2-scope")?.querySelector<HTMLElement>(".v2-brand-mark");
    let previousPush = -1;
    // A single reversible timeline keeps the second act behind the last
    // landing even on a fast wheel jump. Hold the original face for 7svh.
    const target = () => clamp01(window.scrollY / (window.innerHeight * (lowercase ? 1 : span)));
    let cur = target();
    let last = performance.now();
    const onScroll = () => {
      if (!placements.current.length) measureRef.current();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const goal = target();
      cur += (goal - cur) * (1 - Math.exp(-dt / SMOOTH_MS));
      if (Math.abs(goal - cur) < 0.0005) cur = goal;
      /* Act 2 of the tango: the headline holds until the wordmark/nav
        split settles (act 1 ends ~0.24vh), then the letters fly. */
      const flying = cur / span;
      const push = easeIO(clamp01((cur - 0.55) / 0.1));
      if (brand && push !== previousPush) {
        brand.style.setProperty("--arrow-push", String(push));
        previousPush = push;
      }
      const replacement = lowercase ? clamp01((cur - 0.52) / 0.2) : 0;
      if (flight.get() !== flying) flight.set(flying);
      if (anyActive.current || cur > 0) renderRef.current(flying, replacement);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      brand?.style.removeProperty("--arrow-push");
      window.removeEventListener("scroll", onScroll);
      // Hand the letters back to the lockup so anything bound to `flight`
      // (CTA, cue) returns to its rest state.
      srcEls.current.forEach((el) => {
        el.style.translate = "";
        el.style.rotate = "";
        el.style.scale = "";
        el.style.opacity = "";
      });
      staticRefs.current.forEach((el) => {
        el.style.opacity = "0";
      });
      flight.set(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDesktop, reduce, lowercase]);

  if (!isDesktop) return null;

  const label = lowercase && (
      <p
        key="brand-role"
        ref={roleRef}
        aria-hidden="true"
        className="brand-role"
      >
        {GLYPHS.map(({ ch, li, word }) => (
          <span
            key={li}
            style={{
              opacity: reduce ? 1 : 0,
              marginLeft: word !== GLYPHS[li - 1]?.word && li ? "0.24em" : 0,
            }}
          >{ch.toLowerCase()}</span>
        ))}
      </p>
  );

  if (reduce) {
    if (lowercase) return <>{label}</>;
    return (
      <aside
        aria-label="Brand rail"
        className="fixed top-0 left-0 z-40 flex h-screen w-14 items-center justify-center"
      >
        <p
          aria-hidden
          className="-rotate-90 text-[11px] font-bold tracking-[0.32em] whitespace-nowrap uppercase"
        >
          {WORDS.join(" · ")}
        </p>
      </aside>
    );
  }

  return (
    <>
    {label}
    <svg
      aria-hidden
      width="100%"
      height="100%"
      className="pointer-events-none fixed inset-0 z-40 text-ink"
      fill="currentColor"
    >
      {rail.map(({ li, d, rule, x, y }) => (
        <path
          key={`${li}-${d.length}`}
          ref={(el) => {
            if (!el) {
              staticRefs.current.delete(li);
              return;
            }
            staticRefs.current.set(li, el);
            /* Center each glyph on its slot from its own path bbox. */
            const b = el.getBBox();
            el.setAttribute(
              "transform",
              `translate(${x} ${y}) rotate(-90) scale(${RAIL_SCALE}) translate(${-(b.x + b.width / 2)} ${-(b.y + b.height / 2)})`,
            );
          }}
          d={d}
          fillRule={rule as "evenodd" | "nonzero" | undefined}
          style={{ opacity: 0 }}
        />
      ))}
    </svg>
    </>
  );
}
