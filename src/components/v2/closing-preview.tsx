import { useEffect, useRef, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { portfolioGrid } from "@/components/ui/boxes";
import { cancelAutoScroll } from "@/lib/smooth-scroll";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const labels = { bloom: "Pixel Bloom", flip: "Isometric Flip", last: "The Last Pixel" };
type Mode = keyof typeof labels;
const modes = Object.keys(labels) as Mode[];
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => n * n * (3 - 2 * n);
const span = (mode: Mode) => mode === "last" ? 1.94 : 1.18;
const pitch = portfolioGrid.size / 6;
const slope = Math.tan(portfolioGrid.tilt * Math.PI / 180);

// Snap the traveling full stop to an actual face of the background grid.
function origin(w: number, h: number) {
  const row = Math.round(h / (2 * pitch * slope));
  return {
    x: (2 * Math.round((w / (2 * pitch) - row % 2) / 2) + row % 2) * pitch,
    y: row * pitch * slope,
  };
}

export function previewMode() {
  const mode = new URLSearchParams(location.search).get("closing") as Mode;
  return modes.includes(mode) ? mode : null;
}

export function previewPainter(canvas: HTMLCanvasElement, mode: Mode) {
  const ctx = canvas.getContext("2d")!;
  const half = portfolioGrid.size / (mode === "flip" ? 4 : 6);
  const rise = half * Math.tan(portfolioGrid.tilt * Math.PI / 180);
  const face = new Path2D();
  face.moveTo(-half - 1, 0);
  face.lineTo(0, -rise - 0.65);
  face.lineTo(half + 1, 0);
  face.lineTo(0, rise + 0.65);
  face.closePath();
  const seeds = [[0.13, 0.68], [0.41, 0.92], [0.8, 0.72], [0.66, 0.31], [0.26, 0.2]];
  const cells: { x: number; y: number; start: number; ember: boolean; noise: number }[] = [];
  const side = new Path2D("M0 0H1V1H0Z");
  let previous = -1;
  return (top: number) => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.5);
    const p = clamp(1 - top / (h * span(mode)));
    if (!cells.length || canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      previous = -1;
      cells.length = 0;
      const center = origin(w, h);
      const reach = Math.max(center.x, w - center.x) + Math.max(center.y, h - center.y) / slope;
      for (let row = 0; row * rise <= h + rise; row++) {
        for (let col = -1; col * half * 2 < w + half; col++) {
          const x = (2 * col + row % 2) * half, y = row * rise;
          const u = clamp(x / w), v = clamp(y / h);
          const hash = Math.sin(row * 127.1 + col * 311.7 + portfolioGrid.seed) * 43758.5453;
          const noise = hash - Math.floor(hash);
          let start: number;
          if (mode === "bloom") {
            const distance = Math.min(...seeds.map(([a, b]) => Math.hypot(u - a, v - b)));
            start = Math.min(0.69, distance * 1.23 + noise * 0.14 + (1 - v) * 0.1);
          } else if (mode === "flip") {
            start = 0.36 * u + 0.34 * (1 - v) + noise * 0.03;
          } else {
            const dx = Math.abs(x - center.x), dy = Math.abs(y - center.y) / slope;
            const ring = (dx + dy) / reach;
            start = 0.29 + ring * 0.385 + noise * 0.032 * Math.min(1, ring * 6);
          }
          cells.push({ x, y, start, ember: noise > 0.94, noise });
        }
      }
    }
    if (p === previous) return;
    previous = p;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!p || (mode === "last" && p < 0.29)) return;
    ctx.fillStyle = "#090909";
    if (p >= (mode === "last" ? 0.87 : 0.94)) {
      ctx.fillRect(0, 0, w, h);
      return;
    }
    // A continuous ink bed closes the seams behind the raised wave.
    if (mode === "last") {
      for (const cell of cells) {
        if (p - cell.start < 0.08) continue;
        ctx.setTransform(ratio, 0, 0, ratio, cell.x * ratio, cell.y * ratio);
        ctx.fill(face);
      }
    }
    for (const cell of cells) {
      const t = clamp((p - cell.start) / (mode === "flip" ? 0.2 : 0.14));
      if (!t) continue;
      if (mode === "last" && t < 1) {
        // A small leading face rises into relief, then settles flush as its
        // neighbours catch up. Paint back to front so nearer edges occlude it.
        const size = ease(clamp(t * 1.7));
        const lift = Math.sin(Math.PI * t) * rise * (0.55 + cell.noise * 0.75) * size;
        const x = cell.x * ratio, y = (cell.y - lift) * ratio;
        const dx = half * size * ratio, dy = rise * size * ratio;
        ctx.globalAlpha = clamp(t * 4);
        ctx.setTransform(dx, dy, 0, ratio * lift, x - dx, y);
        ctx.fillStyle = "#282521";
        ctx.fill(side);
        ctx.setTransform(dx, -dy, 0, ratio * lift, x, y + dy);
        ctx.fillStyle = "#11100f";
        ctx.fill(side);
        ctx.setTransform(ratio * size, 0, 0, ratio * size, x, y);
        const flash = cell.noise > 0.975 && t > 0.18 && t < 0.52;
        const shade = Math.round(9 + (1 - ease(t)) ** 2 * (56 + cell.noise * 82));
        ctx.fillStyle = flash ? "#f04e12" : `rgb(${shade},${shade},${shade})`;
        ctx.fill(face);
        ctx.globalAlpha = 1;
      } else if (mode === "flip" && t < 1) {
        const angle = Math.PI * ease(t);
        const fold = Math.sin(angle);
        ctx.setTransform(ratio, 0, ratio * fold * 0.55, ratio * Math.abs(Math.cos(angle)), cell.x * ratio, cell.y * ratio);
        ctx.fillStyle = t < 0.5 ? `hsl(36 8% ${96 - 55 * fold}%)` : `hsl(30 3% ${3.5 + 18 * fold}%)`;
        ctx.fill(face);
        ctx.strokeStyle = "rgba(0,0,0,.12)";
        ctx.stroke(face);
      } else {
        ctx.setTransform(ratio, 0, 0, ratio, cell.x * ratio, cell.y * ratio);
        ctx.globalAlpha = ease(t);
        ctx.fillStyle = mode === "bloom" && cell.ember && t < 0.8 ? "#f04e12" : "#090909";
        ctx.fill(face);
        ctx.globalAlpha = 1;
      }
    }
  };
}

export function ClosingPreview({ mode, select }: { mode: Mode; select: (mode: Mode | null) => void }) {
  const pixel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    const closing = document.querySelector<HTMLElement>(".closing-composition")!;
    const source = document.querySelector<HTMLElement>("#practice-heading .mlm-inner span");
    const destination = document.querySelector<HTMLElement>("#contact-heading .mlm-inner span");
    const dot = pixel.current!;
    const scope = closing.closest(".v2-scope")!;
    scope.setAttribute("data-preview", mode);
    const top = () => scrollY + closing.getBoundingClientRect().top;
    const update = () => {
      const remaining = closing.getBoundingClientRect().top;
      const p = clamp(1 - remaining / (innerHeight * span(mode)));
      if (reduce) return;
      scope.toggleAttribute("data-mixing", p > 0.42 && p < 0.94);
      const entry = mode === "last" ? 0.72 : mode === "flip" ? 0.59 : 0.49;
      closing.style.opacity = p > 0 && p < 0.94 ? String(ease(clamp((p - entry) / 0.16))) : "";
      if (mode !== "last" || !source || !destination) return;
      const a = source.getBoundingClientRect(), b = destination.getBoundingClientRect();
      const center = origin(innerWidth, innerHeight);
      const first = ease(clamp((p - 0.025) / 0.265));
      const last = ease(clamp((p - 0.76) / 0.22));
      const launch = Math.sin(Math.PI * first);
      const land = Math.sin(Math.PI * last);
      const x = (a.left + a.width / 2) * (1 - first) + center.x * (first - last) + (b.left + b.width / 2) * last - launch * innerWidth * 0.05 + land * 42;
      const y = Math.max(80, a.bottom - a.width * 0.8) * (1 - first) + center.y * (first - last) + (b.bottom - b.width * 0.8) * last + launch * innerHeight * 0.13 - land * innerHeight * 0.12;
      const active = p > 0.025 && p < 0.98;
      source.style.visibility = destination.style.visibility = active ? "hidden" : "";
      dot.hidden = !active;
      const impact = Math.sin(Math.PI * clamp((p - 0.29) / 0.095));
      const size = 8 + (first - last) * (pitch * Math.SQRT2 - 8) + impact * 7;
      dot.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${size / 10},${size / 10 * (1 - (first - last) * (1 - slope))}) rotate(${45 * (first - last)}deg)`;
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    const start = () => window.scrollTo({ top: top() - innerHeight * span(mode), behavior: "instant" });
    cancelAutoScroll();
    if (reduce) window.scrollTo({ top: top(), behavior: "instant" });
    else start();
    update();
    // Keep the middle of the comparison slow enough to see each tile turn.
    let frame = 0;
    const play = (startTime: number) => {
      const tick = (now: number) => {
        const t = clamp((now - startTime) / (mode === "last" ? 6100 : 4800));
        const progress = mode === "last" ? 0.7 * t + 0.3 * ease(t) : ease(t);
        window.scrollTo({ top: top() - innerHeight * span(mode) * (1 - progress), behavior: "instant" });
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const timer = window.setTimeout(() => {
      if (!reduce) play(performance.now());
    }, 950);
    const stop = () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
    const controls = ["wheel", "touchstart", "keydown", "pointerdown"];
    controls.forEach(event => window.addEventListener(event, stop, { passive: true }));
    return () => {
      stop();
      controls.forEach(event => window.removeEventListener(event, stop));
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      if (source) source.style.visibility = "";
      if (destination) destination.style.visibility = "";
      closing.style.opacity = "";
      dot.hidden = true;
      scope.removeAttribute("data-preview");
      scope.removeAttribute("data-mixing");
    };
  }, [mode, replay, reduce]);

  function choose(next: Mode | null) {
    const url = new URL(location.href);
    if (next) url.searchParams.set("closing", next);
    else url.searchParams.delete("closing");
    history.replaceState(history.state, "", url);
    select(next);
    setReplay(n => n + 1);
  }
  return <>
    {mode === "last" && !reduce && <div aria-hidden="true" style={{ height: "70vh" }} />}
    <div className="preview-pixel" ref={pixel} hidden aria-hidden="true" />
    <div className="closing-switch" role="group" aria-label="Closing preview">
      {modes.map(key => <button key={key} type="button" aria-pressed={key === mode} onClick={() => choose(key)}>{labels[key]}</button>)}
      {!reduce && <button type="button" onClick={() => choose(mode)} aria-label="Replay" title="Replay"><RotateCcw size={16} /></button>}
      <button type="button" onClick={() => choose(null)} aria-label="Close preview" title="Close preview"><X size={16} /></button>
    </div>
  </>;
}
