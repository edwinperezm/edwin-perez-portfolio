"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const INK = "28, 25, 23";
const LINE_GAP = 26; // base px between contours (top of page, "far" plane)
const GAP_GROW = 0.0011; // spacing growth per px of document depth — 3D-plane feel
const AMP_BASE = 5;
const AMP_GROW = 0.0038; // waviness grows with depth, like terrain getting closer
const FREQ = 0.0042;
const PUSH_R = 200; // radius where the cursor opens space between lines
const PUSH_MAX = 52;
const MARGIN = 80;

function hash(ix: number, iy: number) {
  let h = (ix * 374761393 + iy * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function vnoise(x: number, y: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

// one contour line: absolute base Y in document space
type Line = { absY: number; index: number };

export function TopoField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const animate = !reduce && window.matchMedia("(pointer: fine)").matches;

    let raf = 0;
    let running = false;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let docTop = 0;
    let lines: Line[] = [];

    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, energy: 0 };

    function build() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      docTop = rect.top + window.scrollY;

      // Walk the contour spacing from the top of the document so lines flow
      // continuously across every section that mounts this field.
      lines = [];
      let absY = -MARGIN;
      let index = 0;
      while (absY < docTop + height + MARGIN) {
        if (absY > docTop - MARGIN) lines.push({ absY, index });
        absY += LINE_GAP * (1 + absY * GAP_GROW);
        index++;
      }
    }

    function draw(t: number) {
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      const inside =
        pointer.tx > -300 &&
        pointer.tx < width + 300 &&
        pointer.ty > -300 &&
        pointer.ty < height + 300;
      pointer.energy += ((inside ? 1 : 0) - pointer.energy) * 0.05;

      const drift = t * 0.000035;

      for (const line of lines) {
        const localY = line.absY - docTop;
        const amp = AMP_BASE + line.absY * AMP_GROW;
        // index contours every 5th read slightly darker, like a topo map —
        // still lighter than the flag lines were
        const alpha = line.index % 5 === 0 ? 0.16 : 0.1;
        const ny = line.absY * 0.011;

        ctx.beginPath();
        let drawing = false;
        for (let x = -MARGIN; x <= width + MARGIN; x += 7) {
          const wobble =
            (vnoise(x * FREQ, ny + drift) - 0.5) * 2 * amp +
            (vnoise(x * FREQ * 2.7 + 40, ny * 1.9 - drift * 1.4) - 0.5) * amp * 0.55;
          let y = localY + wobble;

          // the cursor opens space: lines push apart and dissolve near it
          let a = alpha;
          if (pointer.energy > 0.01) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const f = Math.exp(-(dx * dx + dy * dy) / (PUSH_R * PUSH_R)) * pointer.energy;
            y += (dy >= 0 ? 1 : -1) * PUSH_MAX * f;
            a *= Math.max(0, 1 - f * 1.9);
          }

          if (a < 0.012) {
            drawing = false;
            continue;
          }
          if (!drawing) {
            ctx.moveTo(x, y);
            drawing = true;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = `rgba(${INK}, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function tick(t: number) {
      draw(t);
      raf = requestAnimationFrame(tick);
    }
    function start() {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    const host = canvas.parentElement ?? document.body;
    function onMove(e: PointerEvent) {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      if (pointer.x === -9999) {
        pointer.x = pointer.tx;
        pointer.y = pointer.ty;
      }
    }

    build();

    if (!animate) {
      draw(0);
      return;
    }

    window.addEventListener("resize", build);
    window.addEventListener("pointermove", onMove, { passive: true });
    const observer = new IntersectionObserver(
      (entries) => (entries[0]?.isIntersecting ? start() : stop()),
      { threshold: 0 },
    );
    observer.observe(host);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener("resize", build);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduce]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
