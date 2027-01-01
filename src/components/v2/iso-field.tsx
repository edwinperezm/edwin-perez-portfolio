"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/*
 * IsoField — halftone "resonance" dot lattice, fixed behind the whole page.
 * Grayscale dots swell along superposed waves; the pointer parts them like
 * water; the hero lockup drags the field as it travels. Soft blurred shapes
 * drift at the edges. Static frame under reduced motion.
 */
const INK = "28,25,23";
const GAP = 12;
const R0 = 1.1;
const R1 = 1.1;
const MOUSE_R = 150;
const MOUSE_PUSH = 14;
const WAKE_PAD = 70;
const WAKE_DRAG = 0.45;

type Blob = { x: number; y: number; r: number; a: number; dark: boolean; sx: number; sy: number };

export function IsoField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const canvas = el;
    const x = canvas.getContext("2d")!;
    if (!x) return;

    let W = 0;
    let H = 0;
    let cols = 0;
    let rows = 0;

    /* soft blurred shapes pinned near the edges — like layer-blur gradients */
    const blobs: Blob[] = [
      { x: -0.1, y: 0.05, r: 620, a: 0.75, dark: false, sx: 0.21, sy: 0.17 },
      { x: 1.1, y: 0.18, r: 700, a: 0.7, dark: false, sx: 0.15, sy: 0.23 },
      { x: -0.08, y: 0.9, r: 660, a: 0.65, dark: false, sx: 0.19, sy: 0.13 },
      { x: 1.08, y: 0.95, r: 600, a: 0.68, dark: false, sx: 0.16, sy: 0.2 },
      { x: 0.5, y: -0.2, r: 560, a: 0.55, dark: false, sx: 0.12, sy: 0.1 },
      { x: 0.5, y: 1.2, r: 640, a: 0.5, dark: false, sx: 0.11, sy: 0.09 },
      { x: 0.85, y: -0.1, r: 420, a: 0.04, dark: true, sx: 0.13, sy: 0.15 },
      { x: 0.15, y: 0.5, r: 380, a: 0.035, dark: true, sx: 0.1, sy: 0.12 },
    ];

    /* pointer state (canvas is fixed → viewport coords) */
    const par = { mx: -9999, my: -9999, tmx: -9999, tmy: -9999 };
    const onMove = (e: PointerEvent) => {
      par.tmx = e.clientX;
      par.tmy = e.clientY;
    };
    const onLeave = () => {
      par.tmx = -9999;
      par.tmy = -9999;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });

    /* the moving lockup drags the field — track its rect + velocity */
    const wake = { x: 0, y: 0, vx: 0, vy: 0, rect: null as DOMRect | null };
    let lockup: HTMLElement | null = null;

    /* amorphous dot-clouds drifting — smooth noise → soft presence mask */
    function presence(dx: number, dy: number, t: number) {
      const n =
        Math.sin(dx * 0.012 + t * 0.13) * Math.sin(dy * 0.014 - t * 0.1) +
        Math.sin((dx + dy) * 0.0075 + t * 0.21) * 0.7 +
        Math.sin(dx * 0.021 - t * 0.07) * Math.sin(dy * 0.017 + t * 0.09) * 0.45;
      const u = Math.min(1, Math.max(0, (n + 0.55) / 1.7));
      return u * u * (3 - 2 * u); // smoothstep
    }

    function drawBlobs(t: number) {
      for (const b of blobs) {
        const bx = (b.x + Math.sin(t * b.sx + b.r) * 0.045) * W;
        const by = (b.y + Math.cos(t * b.sy + b.r * 2) * 0.045) * H;
        const g = x.createRadialGradient(bx, by, 0, bx, by, b.r);
        const c = b.dark ? `rgba(${INK},` : "rgba(255,255,255,";
        g.addColorStop(0, `${c}${b.a})`);
        g.addColorStop(1, `${c}0)`);
        x.fillStyle = g;
        x.fillRect(bx - b.r, by - b.r, b.r * 2, b.r * 2);
      }
    }

    function drawDots(t: number) {
      /* scroll parallax — the field drifts a touch slower than the page */
      const sy = window.scrollY * 0.05;
      /* lockup rect + velocity → wake */
      if (lockup) {
        const r = lockup.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        wake.vx = wake.vx * 0.85 + (cx - wake.x) * 0.15;
        wake.vy = wake.vy * 0.85 + (cy - wake.y) * 0.15;
        wake.x = cx;
        wake.y = cy;
        wake.rect = r;
      }
      for (let j = 0; j < rows; j++) {
        const dy0 = j * GAP - GAP / 2;
        for (let i = 0; i < cols; i++) {
          const dx0 = i * GAP - GAP / 2;
          const p = presence(dx0, dy0 + sy, t);
          if (p < 0.12) continue;
          const r = R0 + R1 * p;
          x.fillStyle = `rgba(${INK},${(0.06 + 0.2 * p).toFixed(3)})`;
          let ox = 0;
          let oy = 0;
          /* pointer parts the dots */
          const mdx = dx0 - par.mx;
          const mdy = dy0 - par.my;
          const md2 = mdx * mdx + mdy * mdy;
          if (md2 < MOUSE_R * MOUSE_R) {
            const md = Math.sqrt(md2) || 1;
            const f = (1 - md / MOUSE_R) * MOUSE_PUSH;
            ox += (mdx / md) * f;
            oy += (mdy / md) * f;
          }
          /* lockup wake — dots inside the expanded rect get dragged */
          const rc = wake.rect;
          if (rc) {
            const inX = dx0 > rc.left - WAKE_PAD && dx0 < rc.right + WAKE_PAD;
            const inY = dy0 > rc.top - WAKE_PAD && dy0 < rc.bottom + WAKE_PAD;
            if (inX && inY) {
              const ex = Math.min(dx0 - rc.left, rc.right - dx0);
              const ey = Math.min(dy0 - rc.top, rc.bottom - dy0);
              const f = Math.min(Math.max(Math.min(ex, ey) / WAKE_PAD, 0), 1);
              ox += wake.vx * WAKE_DRAG * f;
              oy += wake.vy * WAKE_DRAG * f;
            }
          }
          x.beginPath();
          x.arc(dx0 + ox, dy0 + oy, r, 0, 7);
          x.fill();
        }
      }
    }

    let last = performance.now();
    let elapsed = 0;
    function frame(now: number) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;
      par.mx += (par.tmx - par.mx) * 0.08;
      par.my += (par.tmy - par.my) * 0.08;
      x.clearRect(0, 0, W, H);
      drawBlobs(elapsed);
      drawDots(elapsed);
    }

    function staticFrame() {
      x.clearRect(0, 0, W, H);
      drawBlobs(0);
      drawDots(0);
    }

    function size() {
      const r = canvas.getBoundingClientRect();
      const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      x.setTransform(DPR, 0, 0, DPR, 0, 0);
      cols = Math.ceil(W / GAP) + 2;
      rows = Math.ceil(H / GAP) + 2;
      lockup = document.querySelector<HTMLElement>("[data-resonance]");
      if (lockup) {
        const lr = lockup.getBoundingClientRect();
        wake.x = lr.left + lr.width / 2;
        wake.y = lr.top + lr.height / 2;
        wake.rect = lr;
      }
    }

    size();
    window.addEventListener("resize", size);

    let raf = 0;
    let running = false;
    function tick(now: number) {
      frame(now);
      raf = requestAnimationFrame(tick);
    }
    function start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    if (reduce) {
      staticFrame();
    } else {
      start();
    }

    return () => {
      stop();
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduce]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 h-screen w-full"
    />
  );
}
