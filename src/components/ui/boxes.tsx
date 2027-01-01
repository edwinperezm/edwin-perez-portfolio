import { useEffect, useRef } from "react";

const GRID_LINE = "rgba(96, 84, 76, 0.22)";
export const portfolioGrid = { size: 184, tilt: 28, seed: 20 };
const half = portfolioGrid.size / 2;
const rise = half * Math.tan(portfolioGrid.tilt * Math.PI / 180);
const band = rise * 3.2;

function tileSeed(row: number, col: number, seed: number) {
  const hash = Math.sin(row * 127.1 + col * 311.7 + seed) * 43758.5453;
  return hash - Math.floor(hash);
}

function tileProgress(row: number, fraction: number, edge: number) {
  // The last two rows close together after the menu has settled at the top.
  if (row <= 1) return Math.min(1, (rise * 1.65 - edge) / rise);
  const progress = ((row + 0.5) * rise - edge - (fraction - 0.5) * band) / (rise * 1.3);
  return Math.min(1, Math.max(progress, 1 - edge / rise));
}

export function closingInk(x: number, y: number, edge: number, reduce: boolean) {
  if (edge < 1 || y > edge + 4 * rise) return "#f5f3ef";
  if (reduce || y < edge - 4 * rise) return y >= edge ? "#f5f3ef" : "";
  // Invert the diamond projection to find the face under the glyph center.
  const a = Math.round((y / rise + x / half) / 2);
  const b = Math.round((y / rise - x / half) / 2);
  const row = a + b;
  const fraction = tileSeed(row, Math.floor((a - b) / 2), portfolioGrid.seed);
  return tileProgress(row, fraction, edge) >= 0.54 ? "#f5f3ef" : "";
}

// The closing wave colors in the exact tiles the field already draws:
// same positions, same size, same seeded color index — so each dark tile
// reads as the light tile beneath it changing color, never a second mesh.
export function closingPainter(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  // Matches the palette math in Boxes: tint 2 mixes 24% of the tile color
  // into the page tone, so these are the colors actually on screen.
  const lightTops: [number, number, number][] = [
    [246, 245, 244],
    [242, 241, 240],
  ];
  const darkTops: [number, number, number][] = [
    [9, 9, 9],
    [15, 15, 14],
  ];
  const tile = new Path2D();
  tile.moveTo(0, -rise - 0.5);
  tile.lineTo(half + 1, 0);
  tile.lineTo(0, rise + 0.5);
  tile.lineTo(-half - 1, 0);
  tile.closePath();
  return (top: number, reduce: boolean) => {
    if (!ctx) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const edge = top < 1 ? 0 : Math.min(height + rise * 4, top);
    const ratio = Math.min(window.devicePixelRatio, 1.5);
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    // Keep the dark grid through the footer. Reduced motion reveals the
    // same surface with a straight boundary instead of a staggered wave.
    if (reduce) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, edge, width, height);
      ctx.clip();
    }
    const rowStart = Math.max(0, Math.floor((edge - band / 2 - rise * 1.5) / rise));
    for (let row = rowStart; row * rise < height + rise; row++) {
      const y = row * rise;
      for (let col = -1; col * half * 2 < width + half; col++) {
        const x = (col * 2 + row % 2) * half;
        const frac = tileSeed(row, col, portfolioGrid.seed);
        const index = Math.floor(frac * lightTops.length);
        const t = reduce ? 1 : tileProgress(row, frac, edge);
        if (t <= 0) continue;
        const e = t * t * (3 - 2 * t);
        const light = lightTops[index];
        const dark = darkTops[index];
        const r = Math.round(light[0] + (dark[0] - light[0]) * e);
        const g = Math.round(light[1] + (dark[1] - light[1]) * e);
        const b = Math.round(light[2] + (dark[2] - light[2]) * e);
        ctx.setTransform(ratio, 0, 0, ratio, x * ratio, y * ratio);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fill(tile);
        ctx.strokeStyle = e < 0.5 ? GRID_LINE : "rgba(245, 243, 239, 0.05)";
        ctx.lineWidth = 1;
        ctx.stroke(tile);
      }
    }
    if (reduce) ctx.restore();
  };
}

type BoxesProps = {
  className?: string;
  closing?: boolean;
  activity: number;
  colors: readonly string[];
  fade: "radial" | "none";
  grain: number;
  lift: number;
  seed: number;
  shade: number;
  size: number;
  tilt: number;
  tint: number;
};

export function Boxes({
  className,
  closing = false,
  activity,
  colors,
  fade,
  grain,
  lift,
  seed,
  shade,
  size,
  tilt,
  tint,
}: BoxesProps) {
  const planeRef = useRef<HTMLCanvasElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const plane = planeRef.current;
    const base = plane?.getContext("2d");
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !plane || !base) return;
    const scope = canvas.closest(".v2-scope");
    const closingSection = closing ? scope?.querySelector(".closing-composition") : null;
    const opacity = Number(getComputedStyle(canvas).getPropertyValue("--field-opacity"));
    const half = size / 2;
    const rise = half * Math.tan((tilt * Math.PI) / 180);
    const palette = colors.map((color) => ({
      top: `color-mix(in srgb, ${color} ${Math.min(100, tint * 12)}%, #faf9f7)`,
      left: `color-mix(in srgb, ${color} ${100 - shade * 20}%, #494039)`,
      right: `color-mix(in srgb, ${color} ${100 - shade * 45}%, #494039)`,
    }));
    const interactive = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    let width = 0,
      height = 0,
      frame = 0;
    let pointer: { x: number; y: number } | null = null;
    const tiles: { x: number; y: number; row: number; fraction: number; index: number; lift: number; idle: number }[] = [];

    function face(color: string, stroke: string | null, ...points: number[]) {
      if (!ctx) return;
      ctx.beginPath();
      ctx.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function draw() {
      frame = 0;
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const edge = closingSection?.getBoundingClientRect().top ?? Infinity;
      let moving = false;
      for (const tile of tiles) {
        const { x, y, index, row, fraction } = tile;
        const proximity = pointer
          ? Math.max(0, 1 - Math.hypot(pointer.x - x, pointer.y - y) / (size * 0.65))
          : 0;
        const target = half * lift * Math.max(proximity, tile.idle);
        const delta = target - tile.lift;
        if (Math.abs(delta) > 0.08) {
          tile.lift += delta * 0.2;
          moving = true;
        } else tile.lift = target;
        const elevation = tile.lift;
        if (elevation <= 0) continue;
        const top = y - elevation;
        // The wave passes under the raised face before it reaches its top.
        // Mix opaque materials, not layer opacity, so the base never shows through.
        const delay = elevation * Math.min(1, Math.max(0, edge / rise));
        const t = Math.max(0, tileProgress(row, fraction, edge + delay));
        const dark = t * t * (3 - 2 * t);
        const material = (light: string, shadow: string) => {
          const paper = `color-mix(in srgb, ${light} ${opacity * 100}%, #faf9f7)`;
          return dark ? `color-mix(in srgb, ${shadow} ${dark * 100}%, ${paper})` : paper;
        };
        ctx.globalAlpha = Math.min(1, elevation / 2);
        face(material(palette[index].left, "#171615"), null, x - half, top, x, top + rise, x, y + rise, x - half, y);
        face(material(palette[index].right, "#10100f"), null, x, top + rise, x + half, top, x + half, y, x, y + rise);
        ctx.save();
        if (elevation > 1) {
          ctx.shadowColor = `rgba(0, 0, 0, ${Math.min(0.14, elevation * 0.004)})`;
          ctx.shadowBlur = elevation * 0.7;
          ctx.shadowOffsetY = elevation * 0.5;
        }
        face(
          material(palette[index].top, "#242321"),
          dark > 0.5 ? "rgba(245, 243, 239, 0.06)" : `rgba(96, 84, 76, ${0.22 * opacity})`,
          x,
          top - rise,
          x + half,
          top,
          x,
          top + rise,
          x - half,
          top,
        );
        ctx.restore();
      }
      if (moving) schedule();
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function resizeField() {
      if (!canvas || !ctx || !plane || !base) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      plane.width = canvas.width;
      plane.height = canvas.height;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      base.setTransform(ratio, 0, 0, ratio, 0, 0);
      base.strokeStyle = GRID_LINE;
      // Flat faces never move. Rasterize them only when the viewport changes.
      tiles.length = 0;
      for (let r = 0; r <= Math.ceil(height / rise) + 1; r++) {
        for (let c = -1; c <= Math.ceil(width / (2 * half)); c++) {
          const frac = tileSeed(r, c, seed);
          const index = Math.floor(frac * colors.length);
          const x = (2 * c + (r % 2)) * half;
          const y = r * rise;
          base.beginPath();
          base.moveTo(x, y - rise);
          base.lineTo(x + half, y);
          base.lineTo(x, y + rise);
          base.lineTo(x - half, y);
          base.closePath();
          base.fillStyle = palette[index].top;
          base.fill();
          base.stroke();
          tiles.push({ x, y, row: r, fraction: frac, index, idle: 0, lift: 0 });
        }
      }
      schedule();
    }
    function move(e: PointerEvent) {
      if (!interactive.matches || e.pointerType === "touch" || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      schedule();
    }
    function clear() {
      pointer = null;
      if (!interactive.matches)
        tiles.forEach((tile) => {
          tile.lift = 0;
        });
      schedule();
    }
    let phase = seed;
    const idle = window.setInterval(() => {
      if (!interactive.matches || document.hidden || !canvas.getBoundingClientRect().height) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) return;
      phase++;
      /* One at a time: a single tile gets the idle lift each interval, so
        the field never moves in synchronized groups. */
      const hash = Math.sin(phase * 31.7 + seed) * 43758.5453;
      const pick = Math.floor((hash - Math.floor(hash)) * tiles.length);
      tiles.forEach((tile, i) => {
        tile.idle = activity > 0 && i === pick ? 0.5 : 0;
      });
      schedule();
    }, 2200);
    const resize = new ResizeObserver(resizeField);
    resize.observe(canvas);
    if (closingSection) window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", clear);
    interactive.addEventListener("change", clear);
    return () => {
      resize.disconnect();
      window.clearInterval(idle);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", clear);
      interactive.removeEventListener("change", clear);
    };
  }, [activity, closing, colors, lift, seed, shade, size, tilt, tint]);

  return (
    <div aria-hidden="true" className={`boxes-field ${className ?? ""}`} data-fade={fade}>
      <div className="boxes-plane">
        <canvas ref={planeRef} className="block size-full" />
        <div className="boxes-grain" style={{ opacity: grain * 0.16 }} />
      </div>
      {closing && <canvas className="closing-pixels absolute inset-0 size-full" />}
      <canvas ref={ref} className="absolute inset-0 size-full" />
    </div>
  );
}
