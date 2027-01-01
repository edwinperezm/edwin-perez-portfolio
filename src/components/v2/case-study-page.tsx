"use client";

import { useRef, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CinematicChrome } from "@/components/cinematic-chrome";
import { SiteHeader } from "@/components/site-header";
import { SplitWords } from "@/components/split-words";
import { Cursor } from "@/components/v2/cursor";
import {
  adjacentProjects,
  designer,
  navItems,
  padIndex,
  type Project,
  type ProjectStat,
} from "@/lib/portfolio";
import { imageSources } from "@/lib/images";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

const HOME = "/";
const wrap = "mx-auto max-w-7xl px-5 sm:px-8";
const sectionPad = "py-20 sm:py-28";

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

function CaseHero({ project, lines }: { project: Project; lines: string[] }) {
  const reduce = useReducedMotion();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "10%"]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.15, 1]);
  const cover = imageSources(project.image);

  return (
    <section
      ref={heroRef}
      className="relative flex min-h-svh flex-col justify-center overflow-hidden px-5 pt-24 pb-14 sm:px-8"
    >
      <div className={cn("w-full", wrap)}>
        <div className="flex items-baseline justify-between gap-6 text-sm">
          <Link to={HOME} hash="work" className="link-ul inline-flex items-center gap-1.5 text-fg">
            <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
            All work
          </Link>
          <p className="text-muted">
            {project.categoryLabel} · {project.year}
          </p>
        </div>

        <h1 className="mt-10 font-display text-[clamp(2.5rem,9.5vw,8.75rem)] font-semibold uppercase leading-[0.92] tracking-tight sm:mt-14">
          {lines.map((line, index) => (
            <span
              key={line}
              className={cn(
                "block",
                index === lines.length - 1 && lines.length > 1 && "case-title-accent",
              )}
            >
              {line}
            </span>
          ))}
        </h1>

        <div
          data-project-hero
          className="relative mt-10 aspect-[4/3] overflow-hidden bg-surface sm:aspect-[16/10] lg:aspect-[2/1]"
        >
          <motion.div
            className="absolute inset-0 size-full"
            style={reduce ? { y: "0%", scale: 1 } : { y: imgY, scale: imgScale }}
          >
            <picture>
              <source
                type="image/webp"
                srcSet={cover.srcSet}
                sizes="(min-width: 1280px) 1216px, 100vw"
              />
              <img
                src={cover.fallback}
                alt={project.alt}
                width={1600}
                height={900}
                loading="eager"
                decoding="async"
                className="size-full object-cover"
              />
            </picture>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function CaseFact({
  label,
  value,
  ruled = true,
}: {
  label: string;
  value: string;
  ruled?: boolean;
}) {
  const reduce = useReducedMotion();
  const rowRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: rowRef,
    offset: ["start 95%", "start 70%"],
  });
  const lineScale = useTransform(scrollYProgress, [0, 0.8], [0, 1]);
  const opacity = useTransform(scrollYProgress, [0, 1], [0.2, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [14, 0]);

  return (
    <div ref={rowRef} className="relative py-4">
      {ruled ? (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px origin-left bg-fg/15"
          style={{ scaleX: reduce ? 1 : lineScale }}
        />
      ) : null}
      <motion.div
        className="grid grid-cols-[6.5rem_1fr] items-baseline gap-x-4 sm:grid-cols-[8rem_1fr]"
        style={reduce ? { opacity: 1, y: 0 } : { opacity, y }}
      >
        <dt className="text-sm text-muted">{label}</dt>
        <dd className="text-base leading-snug">{value}</dd>
      </motion.div>
    </div>
  );
}

function CaseIntro({ project }: { project: Project }) {
  return (
    <section className="border-t border-fg/10" aria-labelledby="case-overview">
      <h2 id="case-overview" className="sr-only">
        Overview
      </h2>
      <div className={cn(wrap, sectionPad)}>
        <div className="grid grid-cols-12 gap-x-6 gap-y-10">
          <p className="col-span-12 text-[clamp(1.4rem,2.4vw,2rem)] font-medium leading-snug lg:col-span-7">
            {project.description}
          </p>
          <dl className="case-sheet col-span-12 px-6 py-2 sm:px-8 lg:col-span-4 lg:col-start-9">
            <CaseFact label="Client" value={project.client} ruled={false} />
            <CaseFact label="Role" value={project.role} />
            <CaseFact label="Team" value={project.team} />
            <CaseFact label="Status" value={project.outcome} />
          </dl>
        </div>
      </div>
    </section>
  );
}

function CaseProblem({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 88%", "end 45%"],
  });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    ref.current?.style.setProperty("--p", String(v));
  });

  const words = text.split(/\s+/).filter(Boolean);

  return (
    <section className="border-t border-fg/10" aria-labelledby="case-problem">
      <h2 id="case-problem" className="sr-only">
        The problem
      </h2>
      <div className={cn(wrap, sectionPad)}>
        <p
          ref={ref}
          className="scrub max-w-5xl text-[clamp(1.9rem,4.4vw,4.25rem)] font-medium leading-[1.08] tracking-tight"
          style={{ "--n": words.length / 6 } as CSSProperties}
        >
          {words.map((word, i) => (
            <span
              key={`${i}-${word}`}
              className="scrub-word"
              style={{ "--i": i / words.length } as CSSProperties}
            >
              {word}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

function ApproachRow({ step, index, reduce }: { step: string; index: number; reduce: boolean }) {
  const rowRef = useRef<HTMLLIElement>(null);
  const { scrollYProgress } = useScroll({
    target: rowRef,
    offset: ["start 92%", "start 62%"],
  });
  const opacity = useTransform(scrollYProgress, [0, 1], [0.15, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [24, 0]);

  return (
    <li ref={rowRef} className="case-sheet">
      <motion.div
        className="grid grid-cols-12 items-baseline gap-x-6 px-6 py-7 sm:px-8 sm:py-9"
        style={reduce ? { opacity: 1, y: 0 } : { opacity, y }}
      >
        <span className="case-step-num col-span-3 font-display text-2xl font-medium tabular-nums sm:col-span-2 sm:text-3xl">
          {padIndex(index + 1)}
        </span>
        <p className="col-span-9 text-lg leading-snug sm:col-span-10 sm:text-xl">{step}</p>
      </motion.div>
    </li>
  );
}

function CaseApproach({ project }: { project: Project }) {
  const reduce = useReducedMotion();

  return (
    <section className="border-t border-fg/10" aria-labelledby="case-approach">
      <h2 id="case-approach" className="sr-only">
        Approach
      </h2>
      <div className={cn(wrap, sectionPad)}>
        <ol className="flex list-none flex-col gap-4">
          {project.approach.map((step, i) => (
            <ApproachRow key={step} step={step} index={i} reduce={reduce} />
          ))}
        </ol>
      </div>
    </section>
  );
}

function CaseScreens({ gallery }: { gallery: string[] }) {
  return (
    <section className="border-t border-fg/10" aria-labelledby="case-screens">
      <h2 id="case-screens" className="sr-only">
        Screens
      </h2>
      <div className={cn(wrap, sectionPad)}>
        <div className="grid gap-0 sm:grid-cols-2">
          {gallery.map((src) => {
            const img = imageSources(src);
            return (
              <div key={src} className={cn("relative aspect-square overflow-hidden bg-surface")}>
                <picture>
                  <source
                    type="image/webp"
                    srcSet={img.srcSet}
                    sizes="(min-width: 640px) 50vw, 100vw"
                  />
                  <img
                    src={img.fallback}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover"
                  />
                </picture>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CaseStats({ stats }: { stats: readonly ProjectStat[] }) {
  return (
    <section className="border-t border-fg/10" aria-labelledby="case-stats">
      <h2 id="case-stats" className="sr-only">
        Scope
      </h2>
      <div className={cn(wrap, "py-16 sm:py-20")}>
        <dl className="grid grid-cols-3 gap-x-6 gap-y-8">
          {stats.map((stat) => (
            <div key={stat.label} className="border-t border-fg/20 pt-5">
              <dt className="text-sm text-muted">{stat.label}</dt>
              <dd className="mt-3 font-display text-[clamp(1.75rem,4.5vw,3.75rem)] font-semibold leading-none">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function CaseResult({ project }: { project: Project }) {
  return (
    <section className="case-band border-t border-fg/10" aria-labelledby="case-result">
      <h2 id="case-result" className="sr-only">
        What it became
      </h2>
      <div className={cn(wrap, sectionPad)}>
        <SplitWords
          as="p"
          text={project.result}
          className="max-w-5xl text-[clamp(1.9rem,4.4vw,4.25rem)] font-medium leading-[1.08] tracking-tight"
        />
      </div>
    </section>
  );
}

function CaseNext({ project }: { project: Project }) {
  const { prev, next } = adjacentProjects(project.slug);
  if (!next) return null;
  const thumb = imageSources(next.image);

  return (
    <section className="case-band border-t border-fg/10">
      <div className={cn(wrap, "py-16 sm:py-24")}>
        <div className="flex items-baseline justify-between gap-6 text-sm text-muted">
          {prev ? (
            <Link
              to="/work/$slug"
              params={{ slug: prev.slug }}
              className="link-ul inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
              {prev.title}
            </Link>
          ) : (
            <span />
          )}
          <Link to={HOME} hash="work" className="link-ul">
            All work
          </Link>
        </div>

        <Link
          to="/work/$slug"
          params={{ slug: next.slug }}
          data-project-open
          className="group mt-10 grid grid-cols-12 items-end gap-x-6 gap-y-5"
        >
          <p className="col-span-12 text-sm text-muted">Next project</p>
          <p className="col-span-12 font-display text-[clamp(2rem,6vw,4.5rem)] font-semibold uppercase leading-[0.95] transition-transform duration-emphasis ease-out-smooth group-hover:translate-x-3 sm:col-span-7">
            {next.title}
          </p>
          <div className="col-span-12 sm:col-span-5">
            <div
              data-project-media
              className={cn("relative aspect-square overflow-hidden bg-surface")}
            >
              <img
                src={thumb.fallback}
                alt=""
                loading="lazy"
                decoding="async"
                className="size-full object-cover transition-transform duration-emphasis ease-out-smooth group-hover:scale-105"
              />
            </div>
            <p className="mt-3 flex items-center justify-between text-sm text-muted">
              <span>
                {next.year} · {next.categoryLabel}
              </span>
              <ArrowRight
                className="size-4 transition-transform duration-emphasis group-hover:translate-x-1"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </p>
          </div>
        </Link>
      </div>
    </section>
  );
}

function CaseFooter() {
  return (
    <footer className="case-footer border-t border-fg/10 md:pr-36">
      <div
        className={cn(
          wrap,
          "flex flex-col gap-6 py-8 md:flex-row md:items-center md:justify-between",
        )}
      >
        <p className="text-sm text-fg/80">
          © {new Date().getFullYear()} {designer.name}
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  to={HOME}
                  hash={item.href.slice(1)}
                  className="link-ul text-sm text-fg/80 transition-colors duration-quick hover:text-fg"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-fg/80">
          <li>
            <a
              href={`mailto:${designer.email}`}
              className="link-ul transition-colors duration-quick hover:text-fg"
            >
              {designer.email}
            </a>
          </li>
          <li>
            <a
              href="/resume"
              target="_blank"
              rel="noopener"
              className="link-ul transition-colors duration-quick hover:text-fg"
            >
              Resume ↗
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}

export function CaseStudyPage({ project }: { project: Project }) {
  const lines = splitTitle(project.title);
  const gallery = project.gallery ?? [];

  return (
    <div className="v2-cursor relative min-h-screen bg-bg text-fg">
      <a
        href="#case-main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-90 focus:bg-fg focus:px-4 focus:py-2 focus:text-sm focus:text-bg"
      >
        Skip to content
      </a>
      <SiteHeader home={HOME} active="work" />
      <main id="case-main" className="md:pr-36">
        <CaseHero project={project} lines={lines} />
        <CaseIntro project={project} />
        <CaseProblem text={project.problem} />
        <CaseApproach project={project} />
        {gallery.length > 0 ? <CaseScreens gallery={gallery} /> : null}
        <CaseStats stats={project.stats} />
        <CaseResult project={project} />
        <CaseNext project={project} />
      </main>
      <CaseFooter />
      <Cursor />
      <CinematicChrome />
    </div>
  );
}
