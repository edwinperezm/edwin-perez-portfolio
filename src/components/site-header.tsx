"use client";

import { ArrowUp, Menu, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { closingInk } from "@/components/ui/boxes";
import { designer, navItems } from "@/lib/portfolio";
import { sectionY } from "@/lib/smooth-scroll";
import { useMediaQuery } from "@/lib/use-media-query";
import { useReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg";

/* Active-section tracking. During a nav jump the highlight goes straight to
  the destination instead of ticking through every section the page passes. */
function useCurrentSection(active?: string) {
  const [activeId, setActiveId] = useState<string>("top");
  const current = active ?? activeId;

  useEffect(() => {
    const sections = ["top", ...navItems.map((item) => item.id)]
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => Boolean(node));

    let frame = 0;
    let locked: string | null = null;
    const update = () => {
      frame = 0;
      if (locked) return;
      const current = sections
        .filter((section) => section.getBoundingClientRect().top <= window.innerHeight * 0.35)
        .at(-1);
      setActiveId(current?.id ?? "top");
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onIntent = (event: Event) => {
      locked = (event as CustomEvent<string>).detail;
      setActiveId(locked);
    };
    const onEnd = () => {
      locked = null;
      schedule();
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("nav:intent", onIntent);
    window.addEventListener("autoscroll:end", onEnd);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("nav:intent", onIntent);
      window.removeEventListener("autoscroll:end", onEnd);
    };
  }, []);

  return current;
}

// Signed distance along a straight baseline, quarter circle, then vertical rail.
// Equal distances between glyph centers preserve spacing throughout the turn.
function corner(distance: number, radius: number) {
  const angle = Math.min(Math.PI / 2, Math.max(0, distance / radius));
  return {
    x: Math.min(0, distance) + radius * (Math.sin(angle) - 1),
    y: radius * (1 - Math.cos(angle)) + Math.max(0, distance - radius * Math.PI / 2),
    angle,
  };
}

function EdgeNavigation({ home, current }: { home: string; current: string }) {
  const root = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  /* A direct /#work load lands mid-choreography: the rail only settles a
    full viewport down, and the browser's own anchor scroll can fire after
    hydration. Watch incoming scrolls for a short window — every landing
    below that line gets raised to the settled position; user input or a
    successful landing disarms the watch. */
  useEffect(() => {
    const id = window.location.hash.slice(1);
    const el = id && id !== "top" ? document.getElementById(id) : null;
    if (!el) return;
    const vh = () => window.innerHeight;
    const deadline = performance.now() + 4000;
    const disarm = () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", disarm);
      window.removeEventListener("touchstart", disarm);
      window.removeEventListener("keydown", disarm);
    };
    const onScroll = () => {
      if (performance.now() > deadline) return disarm();
      const docTop = el.getBoundingClientRect().top + window.scrollY;
      if (docTop < vh() && window.scrollY < vh()) {
        window.scrollTo({ top: vh(), behavior: "auto" });
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", disarm, { passive: true });
    window.addEventListener("touchstart", disarm, { passive: true });
    window.addEventListener("keydown", disarm);
    return disarm;
  }, []);

  useLayoutEffect(() => {
    const links = Array.from(root.current!.querySelectorAll("a"));
    const radius = 24;
    const arc = radius * Math.PI / 2;
    const target = () => Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.55)));
    let progress = target();
    let frame = 0;
    let last = performance.now();
    const words = links.map((link, index) => ({
      link, brand: index === 0, width: 0, start: 0, hover: 0,
      letters: Array.from(link.querySelectorAll<HTMLElement>("span, i"), node => ({ node, center: 0 })),
    }));
    let length = 0;
    let railTop = 0;
    let brandTop = 0;
    let roleCenters: number[] = [];
    const closing = document.querySelector(".v2-scope .closing-composition");
    const heading = closing?.querySelector("#contact-heading");
    const deck = document.querySelector<HTMLElement>(".v2-scope .practice-stack");
    const dockActions = document.querySelector<HTMLElement>(".v2-scope .hero-dock-spacer");
    const reelHeading = document.querySelector<HTMLElement>(".v2-scope .work-reel .reel-heading");
    const clamp = (n: number) => Math.max(0, Math.min(1, n));
    const phase = (n: number) => reduce ? Number(n >= 0.5) : clamp(n);

    function draw(now: number) {
      frame = 0;
      const dt = Math.min(64, now - last);
      last = now;
      const goal = reduce ? Number(target() > 0) : target();
      progress += (goal - progress) * (1 - Math.exp(-dt / 75));
      if (reduce || Math.abs(goal - progress) < 0.0005) progress = goal;
      let moving = progress !== goal;
      const height = window.innerHeight;
      /* Classic navbar rest: wordmark on the left, menu on the right.
        On scroll the letters bend around their own corners onto the
        side rails — the menu never emerges from the center. */
      const split = clamp(progress / 0.42);
      /* The CTAs scroll away normally and simply dissolve in place as
         "Take a look" rises toward them — they never reach or overlap
         the section. The fade also keys on scroll so it can't return
         when the section's parallax settles back down. */
      if (dockActions) {
        const gap =
          (reelHeading?.getBoundingClientRect().top ?? height * 2) -
          dockActions.getBoundingClientRect().bottom;
        const gone = Math.min(
          clamp((320 - window.scrollY) / 120),
          clamp((gap - 56) / 105),
        );
        dockActions.style.opacity = String(reduce ? Number(gone >= 1) : gone);
        dockActions.inert = gone < 1;
      }
      const front = closing?.getBoundingClientRect().top ?? height * 2;
      const approach = 1 - front / height;
      const finish = phase((approach - 0.12) / 0.82);
      const title = finish && heading ? heading.getBoundingClientRect() : null;
      // Lift the menu up the rail first. The last sheet clears the corner
      // before the first link turns left, then the whole line settles.
      const pivot = Math.min(0.44, 1 - 405 / height);
      const climb = reduce ? Number(front < 80) : clamp((approach + 0.08) / (pivot + 0.08));
      const turn = reduce ? climb : clamp((approach - pivot) / (0.93 - pivot));
      const exit = clamp((approach + 0.04) / (pivot + 0.08));
      if (deck) deck.style.translate = exit && !reduce
        ? `0 ${-(height * (1 - pivot) - 65) * exit * exit * (3 - 2 * exit)}px` : "";
      const roleBox = role?.getBoundingClientRect();
      // Unroll the descriptor from its vertical baseline onto the second line.
      // The hero owns transform; the independent translate/rotate properties
      // let the closing motion reverse without resetting the hero animation.
      const roleEl = role;
      if (roleEl && roleBox?.height) {
        // Slide down the cleared rail first; never sweep through the name.
        const slide = phase((finish - 0.38) / 0.26);
        const t = phase((finish - 0.64) / 0.36);
        const distance = (title?.left ?? 28) - 28;
        const travel = arc - (arc + roleBox.height + distance - radius) * t;
        const baseline = roleBox.top - radius;
        const y = baseline + ((title?.top ?? 0) - 40 - baseline) * slide;
        roleCenters.forEach((center, index) => {
          const letter = roleEl.children[index] as HTMLElement;
          const point = corner(travel + roleBox.height - center, radius);
          letter.style.color = closingInk(28 - point.x, y + point.y, front, reduce);
          letter.style.translate = slide ? `${roleBox.bottom - center - y - point.y}px ${-point.x}px` : "";
          letter.style.rotate = t ? `${Math.PI / 2 - point.angle}rad` : "";
        });
      }
      for (const word of words) {
        const { brand, link, width, start } = word;
        const leaving = brand ? finish : climb;
        const open = !brand && !leaving && goal === 1 && progress === 1 && link.matches(":hover, :focus-visible");
        word.hover += (Number(open) - word.hover) * (1 - Math.exp(-dt / 105));
        if (reduce || Math.abs(Number(open) - word.hover) < 0.002) word.hover = Number(open);
        moving ||= word.hover !== Number(open);
        const dock = brand ? brandTop : railTop + start;
        const origin = brand ? -width : start - length;
        // Clear the left rail before the first flying C reaches its slot.
        const travelProgress = brand && role
          ? clamp(progress / 0.18)
          : split;
        let travel = origin + (arc + dock - origin) * travelProgress;
        let shift = 0;
        if (title && brand && roleBox?.height) {
          const t = phase(finish / 0.5);
          const destination = title.left - 28 + width - radius;
          travel = arc - (arc + destination) * t;
          const baseline = dock + 22;
          shift = baseline + (title.top - 65 - 36 - baseline) * t;
        } else if (!brand) {
          const destination = start - length / 2 - window.innerWidth / 2 + 32 + radius;
          const cornerStart = arc + start;
          travel += (cornerStart - travel) * climb;
          const glide = turn * turn * (3 - 2 * turn) + 0.45 * turn * (1 - turn) ** 2;
          travel += (destination - travel) * glide;
        }
        const base = corner(travel, radius);
        const sign = brand ? -1 : 1;
        link.style.transform = `translate(${sign * base.x}px, ${base.y + shift}px)`;
        link.toggleAttribute("data-docked", travelProgress === 1 && !leaving);
        for (const { node, center } of word.letters) {
          const offset = brand ? width - center : node.tagName === "I" ? center - 5 : center;
          const point = corner(travel + offset, radius);
          if (word.hover > 0 && !leaving) {
            // Unwind just this label around its own corner, not the whole menu.
            const turn = corner(arc + offset - (arc + width) * word.hover, radius);
            const mix = Math.min(1, progress * 5, word.hover * 5);
            point.x += (turn.x - point.x) * mix;
            point.y += (turn.y + dock + (radius + width / 2) * word.hover - point.y) * mix;
            point.angle += (turn.angle - point.angle) * mix;
          }
          node.style.transform = `translate(${sign * (point.x - base.x)}px, ${point.y - base.y}px) translate(-50%, -50%) rotate(${sign * point.angle}rad)`;
          const x = brand ? 28 - point.x : window.innerWidth - 32 + point.x;
          node.style.color = closingInk(x, 36 + shift + point.y, front, reduce);
        }
      }
      if (moving) frame = requestAnimationFrame(draw);
    }
    function schedule() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
    function measure() {
      length = 0;
      const gap = Math.min(28, Math.max(10, window.innerHeight / 16));
      for (const word of words) {
        word.start = length;
        word.width = 0;
        for (const letter of word.letters) {
          const w = parseFloat(getComputedStyle(letter.node).width);
          letter.center = word.width + w / 2;
          word.width += w + (letter.node.tagName === "I" ? 3 : 0);
        }
        if (!word.brand) length += word.width + gap;
      }
      length -= gap;
      railTop = Math.max(0, (window.innerHeight - length) / 2 - 60);
      const height = window.innerHeight;
      // Keep the role's baseline independent of the space opened by the arrow.
      const nameSpace = words[0].width + 12;
      if (role) role.style.top = `calc(50% - ${nameSpace / 2}px)`;
      const roleHeight = role?.getBoundingClientRect().height ?? 0;
      if (role) roleCenters = Array.from(role.children, child => {
        const span = child as HTMLElement;
        return span.offsetLeft + span.offsetWidth / 2;
      });
      const top = roleHeight
        ? (height + roleHeight - nameSpace) / 2 + 26
        : (height - words[0].width) / 2;
      brandTop = Math.max(0, top - 36 - radius);
      for (const word of words) word.link.style.setProperty("--word", `${word.width}px`);
      cancelAnimationFrame(frame);
      draw(performance.now());
    }
    const observer = new ResizeObserver(measure);
    // The rail can hydrate after the nav on direct section links.
    const scope = closing?.closest(".v2-scope");
    let role: HTMLElement | null = null;
    const bindRole = () => {
      const next = scope?.querySelector<HTMLElement>(".brand-role") ?? null;
      if (next === role) return;
      if (role) observer.unobserve(role);
      role = next;
      if (role) observer.observe(role);
      measure();
    };
    const railObserver = new MutationObserver(bindRole);
    if (scope) railObserver.observe(scope, { childList: true });
    bindRole();
    if (closing) observer.observe(closing);
    if (heading) observer.observe(heading);
    for (const { link, letters } of words) {
      letters.forEach(({ node }) => observer.observe(node));
      for (const event of ["pointerenter", "pointerleave", "focus", "blur"]) link.addEventListener(event, schedule);
    }
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", schedule, { passive: true });
    measure();
    return () => {
      railObserver.disconnect();
      if (deck) deck.style.translate = "";
      if (dockActions) {
        dockActions.style.opacity = "";
        dockActions.inert = false;
      }
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", schedule);
      for (const { link } of words) {
        for (const event of ["pointerenter", "pointerleave", "focus", "blur"]) link.removeEventListener(event, schedule);
      }
    };
  }, [reduce]);

  const letters = (label: string) => Array.from(label, (letter, i) => (
    <span key={i} aria-hidden="true">{letter}</span>
  ));
  return (
    <div ref={root} className="edge-navigation">
      <a href={`${home}#top`} aria-label={`${designer.name}, home`} className="v2-brand-mark">
        {letters(designer.wordmark)}
        <ArrowUp className="brand-arrow" size={18} strokeWidth={1.7} aria-hidden />
      </a>
      <nav aria-label="Primary" className="v2-morph-nav">
        {navItems.map(item => (
          <a key={item.id} href={`${home}${item.href}`} aria-label={item.label}
            aria-current={current === item.id ? "location" : undefined}>
            <i aria-hidden="true" />{letters(item.label)}
          </a>
        ))}
      </nav>
    </div>
  );
}

/* Desktop V1 keeps its measured flag-rail navigation. */
function RightRailNav({ home, current }: { home: string; current: string }) {
  const sectionHref = (href: string) => `${home}${href}`;
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const reduce = useReducedMotion();
  const listRef = useRef<HTMLUListElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const squareRef = useRef<HTMLDivElement>(null);
  const ticks = useRef<number[]>([]);

  /* Measure each row's center as an offset down the hairline; the triangle
    rides those offsets and the progress fill lerps between them. */
  const measureTicks = () => {
    const line = lineRef.current;
    const list = listRef.current;
    if (!line || !list) return;
    const lineTop = line.getBoundingClientRect().top;
    ticks.current = Array.from(list.querySelectorAll("li")).map((li) => {
      const r = li.getBoundingClientRect();
      return r.top + r.height / 2 - lineTop;
    });
  };

  const isModern = home === "/" || home === "/v2" || home === "/v3";

  useEffect(() => {
    if (!isDesktop || isModern) return;
    let raf = 0;
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

    const tick = () => {
      const line = lineRef.current;
      const fill = fillRef.current;
      if (line && fill) {
        measureTicks();
        const t = ticks.current;
        const targets = navItems.map((item) => sectionY(item.id));
        const lineH = line.getBoundingClientRect().height;
        let h: number;
        let show = 1;
        if (targets.every((y) => y === null)) {
          /* Case-study pages have no sections — park the fill at the
            first tick (Work is forced active there). */
          h = t[0] ?? 0;
        } else {
          const y = window.scrollY;
          h = 0;
          for (let i = 0; i < targets.length; i++) {
            const yi = targets[i];
            if (yi === null) continue;
            if (y >= yi) {
              const next = targets[i + 1];
              h =
                next !== null && next !== undefined && y <= next && t[i + 1] !== undefined
                  ? lerp(t[i] ?? 0, t[i + 1], (y - yi) / Math.max(1, next - yi))
                  : (t[i] ?? lineH);
            }
          }
          const last = targets.at(-1);
          if (last !== null && last !== undefined && y >= last) h = lineH;
          const first = targets[0];
          if (first !== null && first !== undefined && first > 0)
            show = Math.max(0, Math.min(1, y / first));
        }
        h = Math.max(0, Math.min(lineH, h));
        fill.style.height = `${h}px`;
        const square = squareRef.current;
        if (square) {
          square.style.transform = `translateY(${h - 3.5}px) scale(${show})`;
          square.style.opacity = `${show}`;
        }
      }
      raf = requestAnimationFrame(tick);
    };

    measureTicks();
    raf = requestAnimationFrame(tick);
    const ro = new ResizeObserver(measureTicks);
    if (listRef.current) ro.observe(listRef.current);
    document.fonts?.ready.then(measureTicks);
    window.addEventListener("resize", measureTicks);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measureTicks);
    };
  }, [isDesktop, isModern]);

  if (isModern) {
    return (
      <>
        {isDesktop && <EdgeNavigation home={home} current={current} />}
      </>
    );
  }

  return (
    <>
      <a href={`${home}#top`} aria-label={`${designer.name}, home`} className={cn("fixed top-[26px] left-0 z-50 hidden w-14 text-center text-[13px] font-semibold tracking-tight lowercase text-fg md:block", FOCUS)}>ep</a>
      <nav
        aria-label="Primary"
        className="fixed top-1/2 right-[28px] z-50 hidden w-24 -translate-y-1/2 md:block"
      >
        <ul ref={listRef} className="relative flex flex-col gap-[22px]">
          {/* hairline + progress fill + active flag */}
          <div
            ref={lineRef}
            aria-hidden="true"
            className="absolute top-2 right-0 bottom-2 w-px bg-[var(--color-border)]"
          >
            <div ref={fillRef} className="absolute top-0 right-0 w-px bg-ink" />
            <div
              ref={squareRef}
              aria-hidden="true"
              className="absolute top-0 right-[-3px] size-[7px] bg-[var(--color-folio-ember)] opacity-0"
            />
          </div>
          {navItems.map((item) => {
            const active = current === item.id;
            return (
              <li key={item.href} className="flex h-4 items-center">
                <a
                  href={sectionHref(item.href)}
                  aria-current={active ? "location" : undefined}
                  className={cn("group flex w-full items-center justify-end", FOCUS)}
                >
                  <span className="flex items-center gap-2 transition-transform duration-200 group-hover:-translate-x-0.5">
                    <span
                      className={cn(
                        "text-[13px] font-medium tracking-[-0.01em] transition-colors duration-200 group-hover:text-fg",
                        active ? "text-fg" : "text-muted",
                      )}
                    >
                      {item.label}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-px w-1.5 shrink-0 bg-[var(--color-border-strong)]/30 transition-[width,opacity] duration-200",
                      "group-hover:w-3 group-hover:opacity-100",
                      active && "w-3 opacity-100",
                    )}
                  />
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

export function SiteHeader({
  home = "/",
  active,
}: {
  home?: string;
  /** Force the active nav item (e.g. "work" on case-study pages). */
  active?: string;
}) {
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const current = useCurrentSection(active);
  const sectionHref = (href: string) => `${home}${href}`;

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  return (
    <>
      <RightRailNav home={home} current={current} />

      <header
        className={cn(
          "site-header sticky top-0 z-40 border-b bg-bg/92 backdrop-blur-md md:hidden",
          open ? "border-fg" : "border-transparent",
        )}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <a href={`${home}#top`} className="text-fg" aria-label={`${designer.name}, home`}>
            <span className="text-sm font-semibold tracking-tight lowercase sm:text-base">
              {designer.wordmark}
            </span>
          </a>

          <button
            ref={toggleRef}
            type="button"
            className="relative flex size-11 items-center justify-center text-fg"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <span
              className={cn(
                "absolute transition-[opacity,transform,filter] duration-fast ease-out-smooth",
                open ? "scale-100 opacity-100 blur-none" : "scale-25 opacity-0 blur-xs",
              )}
            >
              <X className="size-5" strokeWidth={1.75} />
            </span>
            <span
              className={cn(
                "transition-[opacity,transform,filter] duration-fast ease-out-smooth",
                open ? "scale-25 opacity-0 blur-xs" : "scale-100 opacity-100 blur-none",
              )}
            >
              <Menu className="size-5" strokeWidth={1.75} />
            </span>
          </button>
        </div>

        <div
          id="mobile-nav"
          hidden={!open}
          className={cn("border-t border-fg bg-bg md:hidden", open ? "block" : "hidden")}
        >
          <nav className="flex flex-col px-5 py-2" aria-label="Mobile">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={sectionHref(item.href)}
                aria-current={current === item.id ? "location" : undefined}
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center border-b border-border font-display text-xl uppercase last:border-b-0"
              >
                {item.label}
              </a>
            ))}
            <a
              href={sectionHref("#contact")}
              onClick={() => setOpen(false)}
              className="cta mt-4 mb-4 w-fit"
            >
              Let’s talk
              <span data-arrow aria-hidden="true">
                →
              </span>
            </a>
          </nav>
        </div>
      </header>
    </>
  );
}
