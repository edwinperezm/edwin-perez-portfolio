"use client";

import { usePortfolioPaths } from "@/lib/portfolio-paths";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { FolioFooter } from "@/components/v2/folio-footer";
import { Cursor } from "@/components/v2/cursor";
import { SiteHeader } from "@/components/site-header";
import { Boxes, portfolioGrid } from "@/components/ui/boxes";
import { adjacentProjects, designer, padIndex, type Project } from "@/lib/portfolio";
import { imageSources } from "@/lib/images";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

/* Ambient tint per project — a whisper of the cover's world behind the hero,
  never a flat brand-color wall. */
const ambient: Record<string, string> = {
  "pdf-editor": "linear-gradient(180deg, #eef3f6 0%, transparent 72%)",
  chatsimpli: "linear-gradient(180deg, #e9f4f4 0%, transparent 72%)",
  quickwerx: "linear-gradient(180deg, #f3efe4 0%, transparent 72%)",
  zitebuilder: "linear-gradient(180deg, #eef0e4 0%, transparent 72%)",
  legalsimpli: "linear-gradient(180deg, #f1ede6 0%, transparent 72%)",
  "win-collective": "linear-gradient(180deg, #f3ece2 0%, transparent 72%)",
};

function splitTitle(title: string): string[] {
  const words = title.split(/\s+/).filter(Boolean);
  if (words.length < 2) return [title];
  const total = words.join(" ").length;
  let best = 1;
  let bestDiff = Number.POSITIVE_INFINITY;
  let acc = 0;
  for (let i = 0; i < words.length - 1; i += 1) {
    acc += words[i].length + 1;
    const diff = Math.abs(total - 2 * acc);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i + 1;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

const clampN = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Renders a title line as word-wrapped letter spans so the scroll flight can
  move each glyph. Spaces stay real whitespace so lines wrap by word. */
function letterize(line: string, start: number, lineIndex: number): { nodes: ReactNode[]; next: number } {
  let i = start;
  const nodes: ReactNode[] = [];
  const words = line.split(" ");
  words.forEach((word, wi) => {
    const letters: ReactNode[] = [];
    for (const ch of word) {
      letters.push(
        <span key={i} data-tl data-i={i} data-l={lineIndex} data-w={letters.length ? undefined : "1"}>
          {ch}
        </span>,
      );
      i += 1;
    }
    nodes.push(
      <span key={`w${wi}`} className="inline-block whitespace-nowrap">
        {letters}
      </span>,
    );
    if (wi < words.length - 1) nodes.push(" ");
  });
  return { nodes, next: i };
}

function Statement({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 90%", "end 50%"] });
  const opacity = useTransform(scrollYProgress, [0, 1], [0.25, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [22, 0]);
  const reduce = useReducedMotion();
  return (
    <motion.p ref={ref} className={className} style={reduce ? undefined : { opacity, y }}>
      {text}
    </motion.p>
  );
}

export function CaseStudyV2({ project, v3 = false }: { project: Project; v3?: boolean }) {
  const { home: homeRoute, work, project: workSlugRoute } = usePortfolioPaths();
  const lines = splitTitle(project.title);
  const cover = imageSources(project.image);
  const gallery = project.gallery ?? [];
  const { next } = adjacentProjects(project.slug);
  const nextCover = next ? imageSources(next.image) : null;
  const reduce = useReducedMotion();
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "8%"]);

  /* Title flight — copied from the hero lockup's FlyingRail interaction:
    letters take off one by one toward the left rail, each with its own
    sinusoidal arc, shrinking to rail size (18px like brand-role) and
    rotating to vertical in the back half — then they dock in a column
    beside edwinpérez and stay, exactly like "creative product designer"
    on the landing rail.

    Robustness mirrors the hero: measure with flight styles cleared (rest
    geometry must be real), retry until letters exist and fonts settle,
    and initialize progress from the live scroll position so a mid-page
    refresh lands directly in the correct state — never swept, stuck or
    half-way. */
  const titleRef = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (reduce) return;
    const root = titleRef.current;
    if (!root) return;
    type Glyph = {
      el: HTMLElement;
      i: number;
      docX: number;
      docY: number;
      ex: number;
      ey: number;
      kEnd: number;
      s: number;
      e: number;
    };
    let glyphs: Glyph[] = [];
    let frame = 0;
    let last = performance.now();
    const easeIO = (v: number) =>
      v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
    const target = () =>
      clampN(window.scrollY / ((window.innerHeight || 1) * 0.42), 0, 1);
    /* Start exactly where the page is — a mid-scroll refresh must not
      replay the flight. */
    let progress = target();

    const compute = (now: number) => {
      frame = 0;
      const dt = Math.min(64, now - last);
      last = now;
      const goal = target();
      progress += (goal - progress) * (1 - Math.exp(-dt / 35));
      if (Math.abs(goal - progress) < 0.0005) progress = goal;
      const moving = progress !== goal;
      const scrollY = window.scrollY;
      for (const g of glyphs) {
        const raw = clampN((progress - g.s) / (g.e - g.s), 0, 1);
        if (raw <= 0) {
          if (g.el.style.transform) g.el.style.transform = "";
          continue;
        }
        const t = easeIO(raw);
        const arcX = 12 + (g.i % 5) * 5;
        const arcY = 30 * (0.35 + ((g.i * 7) % 5) / 5);
        const arc = Math.sin(Math.PI * raw);
        /* Upright through the first half, then rotating to vertical. */
        const rot = -90 * clampN((raw - 0.55) / 0.45, 0, 1);
        /* Shrinking early like the hero, arriving at rail size. */
        const k = lerp(1, g.kEnd, easeIO(clampN(raw / 0.32, 0, 1)));
        const curX = g.docX;
        const curY = g.docY - scrollY;
        const x = lerp(curX, g.ex, t) - arcX * arc;
        const y = lerp(curY, g.ey, t) - arcY * arc;
        g.el.style.transform = `translate3d(${(x - curX).toFixed(1)}px,${(y - curY).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg) scale(${k.toFixed(4)})`;
      }
      frame = requestAnimationFrame(compute);
    };
    const schedule = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(compute);
    };
    const measure = () => {
      const w = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      if (w < 768) {
        glyphs = [];
        return;
      }
      const nodes = [...root.querySelectorAll<HTMLElement>("[data-tl]")];
      if (!nodes.length) return;
      /* Measure with any flight styles cleared, so rest geometry is real —
        otherwise a mid-flight or docked refresh measures garbage. */
      const saved = nodes.map((node) => node.style.transform);
      for (const node of nodes) node.style.transform = "";
      const n = nodes.length;
      const scrollY = window.scrollY;
      /* Rail typography matches brand-role: 18px at the rail. Slots read
        bottom-to-top — first letter lowest — stacked as one continuous
        column ending just above the edwinpérez wordmark zone. */
      const probe = nodes[0];
      const fontSize = probe ? parseFloat(getComputedStyle(probe).fontSize) : 60;
      const kEnd = 18 / fontSize;
      const tracking = 3;
      const wordGap = 8;
      let cursorY = vh / 2 - 100;
      const FRAC = 0.16;
      const rects = nodes.map((node) => node.getBoundingClientRect());
      glyphs = nodes.map((node, i) => {
        const r = rects[i];
        const st = (i / n) * (1 - FRAC);
        /* Rotated to vertical, the glyph's horizontal width becomes its
          vertical extent — advance per letter by its measured width at
          rail scale plus tracking, like a typeset line. */
        const adv = r.width * kEnd + tracking;
        const ey = cursorY - adv / 2;
        cursorY -= adv;
        const next = nodes[i + 1];
        if (next?.dataset.w) cursorY -= wordGap;
        return {
          el: node,
          i,
          docX: r.left + r.width / 2,
          docY: r.top + r.height / 2 + scrollY,
          ex: 28,
          ey,
          kEnd,
          s: st,
          e: st + FRAC,
        };
      });
      /* Restore whatever flight state was applied, then write the correct
        one for the live scroll position. */
      nodes.forEach((node, i) => {
        node.style.transform = saved[i];
      });
      if (firstMeasure) {
        progress = target();
        firstMeasure = false;
      }
      last = performance.now();
      if (!frame) compute(performance.now());
    };
    let firstMeasure = true;
    measure();
    /* Fonts shift letter widths — re-measure when they settle, and retry
      briefly in case the first measure raced the layout. */
    let retries = 0;
    const iv = window.setInterval(() => {
      retries += 1;
      measure();
      if (retries >= 4) window.clearInterval(iv);
    }, 400);
    document.fonts?.ready.then(() => measure()).catch(() => {});
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      window.clearInterval(iv);
      if (frame) cancelAnimationFrame(frame);
      for (const g of glyphs) {
        g.el.style.transform = "";
        g.el.style.opacity = "";
      }
    };
  }, [reduce]);

  return (
    <div className={cn("v2-scope min-h-screen bg-bg text-fg", v3 && "v3-scope")}>
      {/* Same iso-tile field and nav as the landing — the site's identity
         carries into every case study. */}
      <Boxes
        activity={0.16}
        colors={["#EBEBEB", "#D9D9D9"]}
        fade="none"
        grain={0.58}
        lift={0.45}
        {...portfolioGrid}
        shade={0.32}
        tint={2}
      />
      <SiteHeader home={homeRoute} active="work" />
      {/* Ambient project wash — present on arrival, gone once you scroll in. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[130svh]"
        style={{ background: ambient[project.slug] ?? ambient["win-collective"] }}
      />

      <div className="v2-case-wrap relative z-10 mx-auto max-w-6xl px-5 pt-24 sm:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4 text-sm">
          <p className="flex items-baseline gap-2 text-muted">
            <Link to={work} className="link-ul inline-flex items-center gap-1.5 text-fg">
              <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden />
              All work
            </Link>
            <span aria-hidden className="text-subtle">/</span>
            <span>{project.title}</span>
          </p>
          <p className="text-muted">
            {project.categoryLabel} · {project.year}
          </p>
        </div>

        {/* Hero — same sentence-case voice as the home sections. */}
        <h1 ref={titleRef} className="v2-case-title mt-10 font-display">
          {(() => {
            let idx = 0;
            return lines.map((line, i) => {
              const { nodes, next: nextIdx } = letterize(line, idx, i);
              idx = nextIdx;
              const ember = i === lines.length - 1 && lines.length > 1;
              return (
                <span key={line} className="block">
                  {ember ? (
                    <em className="not-italic text-[var(--color-folio-ember)]">{nodes}</em>
                  ) : (
                    nodes
                  )}
                </span>
              );
            });
          })()}
        </h1>

        <div ref={heroRef} className="v2-case-cover relative mt-8 overflow-hidden bg-surface" data-project-hero>
          <motion.div className="absolute inset-0" style={reduce ? undefined : { y: imgY, scale: 1.08 }}>
            <picture>
              <source type="image/webp" srcSet={cover.srcSet} sizes="(min-width: 1280px) 1152px, 100vw" />
              <img src={cover.fallback} alt={project.alt} width={1600} height={900} loading="eager" decoding="async" className="size-full object-cover" />
            </picture>
          </motion.div>
        </div>

        {/* Overview — lead + fact sheet. */}
        <section className="v2-case-section border-t border-fg/10 mt-14" aria-label="Overview">
          <p className="v2-eyebrow">Overview</p>
          <div className="v2-case-overview">
            <Statement text={project.description} className="v2-case-lead" />
            <dl className="v2-case-facts">
              <div><dt>Client</dt><dd>{project.client}</dd></div>
              <div><dt>Role</dt><dd>{project.role}</dd></div>
              <div><dt>Team</dt><dd>{project.team}</dd></div>
              <div><dt>Status</dt><dd>{project.outcome}</dd></div>
            </dl>
          </div>
        </section>

        {/* Problem — one strong statement, tight. */}
        <section className="v2-case-section border-t border-fg/10" aria-label="The problem">
          <p className="v2-eyebrow">The problem</p>
          <Statement text={project.problem} className="v2-case-statement" />
        </section>

        {/* Approach → deliverables cards. */}
        <section className="v2-case-section border-t border-fg/10" aria-label="What I did">
          <p className="v2-eyebrow">What I did</p>
          <div className="v2-deliverables">
            {project.approach.map((step, i) => (
              <article key={step}>
                <p className="v2-deliverable-number tabular-nums">{padIndex(i + 1)}</p>
                <p>{step}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Gallery when present. */}
        {gallery.length > 0 && (
          <section className="v2-case-section border-t border-fg/10" aria-label="Screens">
            <p className="v2-eyebrow">Screens</p>
            <div className="v2-gallery">
              {gallery.map((src) => {
                const img = imageSources(src);
                return (
                  <picture key={src}>
                    <source type="image/webp" srcSet={img.srcSet} sizes="(min-width: 640px) 50vw, 100vw" />
                    <img src={img.fallback} alt="" loading="lazy" decoding="async" />
                  </picture>
                );
              })}
            </div>
          </section>
        )}

        {/* Stats — static, always visible. */}
        <section className="v2-case-section border-t border-fg/10" aria-label="Scope">
          <div className="v2-case-stats">
            {project.stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd className="tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </div>
        </section>

        {/* Result. */}
        <section className="v2-case-section v2-case-band border-t border-fg/10" aria-label="What it became">
          <p className="v2-eyebrow">What it became</p>
          <Statement text={project.result} className="v2-case-statement" />
        </section>

        {/* Closing CTA — the reason the page exists. */}
        <section className="v2-case-section border-t border-fg/10" aria-label="Work together">
          <div className="v2-case-cta">
            <h2>
              Have a product or system to build<span className="v2-accent">?</span>
            </h2>
            <div className="v2-case-actions">
              <Link to={homeRoute} hash="contact" className="cta">
                Book a 30-min call <ArrowRight size={20} data-arrow aria-hidden />
              </Link>
              <a href={`mailto:${designer.email}`} className="folio-text-link">
                Write a note <ArrowUpRight size={18} aria-hidden />
              </a>
            </div>
          </div>
        </section>

        {/* Next project — balanced row, no giant void. */}
        {next && nextCover && (
          <section className="v2-case-section border-t border-fg/10 pb-16" aria-label="Next project">
            <Link to={workSlugRoute} params={{ slug: next.slug }} className="v2-next-project group" data-project-open>
              <div>
                <p className="v2-eyebrow">Next project</p>
                <h2>
                  {next.title}
                  <ArrowUpRight className="v2-next-arrow" size={30} aria-hidden />
                </h2>
                <p className="v2-next-description">{next.description}</p>
                <p className="v2-next-meta">
                  {next.year} · {next.categoryLabel}
                </p>
              </div>
              <div className="v2-next-image" data-project-media>
                <picture>
                  <source type="image/webp" srcSet={nextCover.srcSet} sizes="(min-width: 640px) 40vw, 92vw" />
                  <img src={nextCover.fallback} alt="" loading="lazy" decoding="async" />
                </picture>
              </div>
            </Link>
          </section>
        )}
      </div>

      <FolioFooter home={homeRoute} />
      {!v3 && <Cursor hideOverInputs />}
    </div>
  );
}
