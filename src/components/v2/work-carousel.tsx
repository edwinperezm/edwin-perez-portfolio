"use client";

import { usePortfolioPaths } from "@/lib/portfolio-paths";
import { MaskedLines } from "@/components/v2/masked-lines";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { motion, useMotionValue, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { projects } from "@/lib/portfolio";
import { imageSources } from "@/lib/images";
import { useMediaQuery } from "@/lib/use-media-query";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/* Entrance choreography for the V2 reel. Every card rises on its own clock:
   the ones already visible when the section approaches rise in a slow
   left-to-right cascade tied to the approach scroll; the ones the pin
   reveals horizontally later rise as they slide in — so the cascade keeps
   going all the way through the reel instead of everything lifting at once. */
function ReelItemEntrance({
  revealV,
  index,
  riseDistance = 150,
  children,
}: {
  revealV: number;
  index: number;
  riseDistance?: number;
  children: React.ReactNode;
}) {
  /* Styles written straight to the DOM — no motion values. Scroll-linked
     motion values get handed to WAAPI, whose compositor-side animation then
     owns the transform: "change" events stop reaching JS and any card still
     mid-rise freezes there. Layout math + real scroll events stay correct. */
  const liRef = useRef<HTMLLIElement>(null);

  useLayoutEffect(() => {
    const li = liRef.current;
    if (!li) return;
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    const span = (v: number, start: number, length: number) =>
      clamp01((v - start) / Math.max(0.01, length));
    const compute = () => {
      const section = li.closest(".work-reel") as HTMLElement | null;
      if (!section) return;
      let top = 0;
      for (let el: HTMLElement | null = section; el; el = el.offsetParent as HTMLElement | null) {
        top += el.offsetTop;
      }
      const vh = window.innerHeight;
      const p = clamp01((window.scrollY - top) / Math.max(1, section.offsetHeight - vh));
      const a = clamp01((window.scrollY - (top - vh)) / vh);
      let rise: number;
      let shown: number;
      if (revealV <= 0.02) {
        const t = a * 0.55 + Math.min(1, p / 0.25) * 0.45;
        const len = 0.42;
        const start = Math.min(0.08 + index * 0.18, 1 - len);
        rise = span(t, start, len);
        shown = span(t, start, len * 0.72);
      } else {
        const start = Math.max(0, revealV - 0.015);
        const end = Math.min(0.95, start + 0.1);
        const d = Math.max(0.05, end - start);
        rise = span(p, start, d);
        shown = span(p, start, d * 0.65);
      }
      const offset = riseDistance * (1 - rise);
      li.style.transform = offset < 0.5 ? "" : `translateY(${offset}px)`;
      li.style.opacity = String(shown);
    };
    compute();
    window.addEventListener("scroll", compute, { passive: true });
    window.addEventListener("resize", compute);
    return () => {
      window.removeEventListener("scroll", compute);
      window.removeEventListener("resize", compute);
      li.style.transform = "";
      li.style.opacity = "";
    };
  }, [revealV, index, riseDistance]);

  return (
    <li ref={liRef} className="reel-item">
      {children}
    </li>
  );
}

export function WorkCarousel({ v2 = false }: { v2?: boolean } = {}) {
  const paths = usePortfolioPaths();
  const reduce = useReducedMotion();
  const pinned = useMediaQuery("(min-width: 768px) and (min-height: 600px)") && !reduce;
  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const distanceRef = useRef(0);
  const [distance, setDistance] = useState(0);
  const [revealVs, setRevealVs] = useState<number[]>([]);
  const [bounds, setBounds] = useState({ start: true, end: false });
  const [currentIndex, setCurrentIndex] = useState(0);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });

  const x = useTransform(scrollYProgress, (v) => -v * distanceRef.current);
  const imageX = useTransform(scrollYProgress, [0, 1], ["-2%", "2%"]);

  const updateBounds = useCallback((position: number, total: number) => {
    const start = position < 2;
    const end = position > total - 2;
    setBounds((current) =>
      current.start === start && current.end === end ? current : { start, end },
    );
    if (v2) {
      const width = trackRef.current?.firstElementChild?.getBoundingClientRect().width ?? 0;
      const next = end && total > 0 ? projects.length - 1 : width ? Math.round(position / width) : 0;
      setCurrentIndex(Math.max(0, Math.min(projects.length - 1, next)));
    }
  }, [v2]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const measure = () => {
      const total = Math.max(0, track.offsetWidth - viewport.clientWidth);
      distanceRef.current = total;
      setDistance(total);
      if (pinned) x.set(-scrollYProgress.get() * total);
      /* For each card: the fraction of pin travel at which its left edge
        first crosses the viewport's right edge — the moment the horizontal
        scroll starts revealing it. Cards already visible at pin start
        get 0, so their entrance is driven by the approach instead. */
      if (total > 0) {
        const vw = viewport.clientWidth;
        setRevealVs(
          Array.from(track.children).map((child) =>
            Math.max(0, Math.min(1, ((child as HTMLElement).offsetLeft - vw) / total)),
          ),
        );
      }
      updateBounds(pinned ? scrollYProgress.get() * total : viewport.scrollLeft, total);
    };
    measure();
    if (pinned) viewport.scrollLeft = 0;
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(track);
    return () => observer.disconnect();
  }, [pinned, scrollYProgress, updateBounds]);

  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    if (pinned) updateBounds(progress * distance, distance);
  });

  useEffect(() => {
    if (!pinned || !v2) return;
    const section = sectionRef.current;
    if (!section) return;
    const lift = () => {
      const u = Math.min(1, Math.max(0, window.scrollY / window.innerHeight));
      section.style.translate = `0 ${Math.round(-150 * Math.sin(Math.PI * u))}px`;
    };
    lift();
    window.addEventListener("scroll", lift, { passive: true });
    return () => {
      window.removeEventListener("scroll", lift);
      section.style.translate = "";
    };
  }, [pinned, v2]);

  function moveTo(position: number, behavior: ScrollBehavior = reduce ? "instant" : "smooth") {
    const viewport = viewportRef.current;
    const section = sectionRef.current;
    if (!viewport || !section) return;
    const next = Math.max(0, Math.min(distance, position));
    if (pinned && distance > 0) {
      const top = section.getBoundingClientRect().top + window.scrollY;
      const travel = section.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + (next / distance) * travel, behavior });
    } else {
      viewport.scrollTo({ left: next, behavior });
    }
  }

  function step(direction: number) {
    const width = trackRef.current?.firstElementChild?.getBoundingClientRect().width ?? 0;
    const position = pinned
      ? scrollYProgress.get() * distance
      : (viewportRef.current?.scrollLeft ?? 0);
    moveTo(position + direction * width);
  }

  function revealCard(index: number) {
    const card = trackRef.current?.children[index] as HTMLElement | undefined;
    const viewport = viewportRef.current;
    if (!card || !viewport) return;
    const rect = card.getBoundingClientRect();
    const frame = viewport.getBoundingClientRect();
    if (rect.left < frame.left || rect.right > frame.right) {
      const padding = parseFloat(getComputedStyle(trackRef.current!).paddingLeft);
      moveTo(card.offsetLeft - padding, "instant");
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const links = Array.from(trackRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? []);
    const current = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (current < 0) return;
    const keys: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: links.length - 1,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const index = Math.max(0, Math.min(links.length - 1, keys[event.key]));
    links[index]?.focus({ preventScroll: true });
    revealCard(index);
  }

  return (
    <section
      id="work"
      ref={sectionRef}
      className="work-reel relative"
      aria-labelledby="work-heading"
      style={
        {
          "--project-count": projects.length,
          ...(distance > 0 ? { "--reel-distance": `${distance}px` } : {}),
        } as CSSProperties
      }
    >
      <div className="reel-stage">
        <div className="folio-shell reel-heading relative">
          <h2 id="work-heading">
            {v2 ? (
              <MaskedLines lines={[<>Take a look<span>.</span></>]} />
            ) : (
              <>Selected work<span>.</span></>
            )}
          </h2>
          <div className="reel-controls" aria-label="Project carousel controls">
            {v2 && (
              <>
                <a href={paths.work} className="folio-text-link v2-all-work" aria-label="All work">
                  All work
                  <ArrowUpRight size={16} aria-hidden />
                </a>
                <span className="v2-reel-counter sr-only" aria-label={`Project ${currentIndex + 1} of ${projects.length}`}>
                  Project {currentIndex + 1} of {projects.length}
                </span>
              </>
            )}
            <button
              type="button"
              className="folio-icon-button"
              aria-label="Previous projects"
              aria-controls="project-reel"
              disabled={bounds.start}
              onClick={() => step(-1)}
            >
              <ArrowLeft size={22} aria-hidden />
            </button>
            <button
              type="button"
              className="folio-icon-button"
              aria-label="Next projects"
              aria-controls="project-reel"
              disabled={bounds.end}
              onClick={() => step(1)}
            >
              <ArrowRight size={22} aria-hidden />
            </button>
          </div>
        </div>
        <div
          ref={viewportRef}
          id="project-reel"
          className="reel-viewport"
          onKeyDown={onKeyDown}
          onScroll={(event) => {
            if (!pinned) updateBounds(event.currentTarget.scrollLeft, distance);
          }}
        >
          <motion.ul ref={trackRef} className="reel-track" style={pinned ? { x } : undefined}>
            {projects.map((project, index) => {
              const image = imageSources(project.image);
              const cardBody = (<>
                  <Link
                    to={paths.project}
                    params={{ slug: project.slug }}
                    data-cursor="view"
                    data-project-open
                    className="reel-card"
                    aria-label={`View ${project.title} case study`}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(":focus-visible")) revealCard(index);
                    }}
                  >
                    <div className="reel-image" data-project-media>
                      <motion.div
                        className="reel-image-pan"
                        style={pinned ? { x: imageX, scale: 1.05 } : undefined}
                      >
                        <picture>
                          <source
                            type="image/webp"
                            srcSet={image.srcSet}
                            sizes="(min-width: 768px) 50vw, 82vw"
                          />
                          <img
                            src={image.fallback}
                            alt=""
                            width={1200}
                            height={1200}
                            loading={index < 2 ? "eager" : "lazy"}
                            decoding="async"
                          />
                        </picture>
                      </motion.div>
                      <span className="reel-open" aria-hidden="true">
                        <ArrowUpRight size={24} />
                      </span>
                    </div>
                    <div className="reel-caption">
                      <div>
                        <h3>{project.title}</h3>
                        <p>{project.role}</p>
                      </div>
                      <span className="reel-year">{project.year}</span>
                    </div>
                  </Link>
              </>);
              return v2 && pinned ? (
                <ReelItemEntrance
                  key={project.slug}
                  revealV={revealVs[index] ?? 0}
                  index={index}
                  riseDistance={v2 ? 72 : 150}
                >
                  {cardBody}
                </ReelItemEntrance>
              ) : (
                <li key={project.slug} className="reel-item">
                  {cardBody}
                </li>
              );
            })}
          </motion.ul>
        </div>
      </div>
    </section>
  );
}
