/* One owner for programmatic page scrolling. Every nav jump, hero hand-off
  and section link goes through here, so two scripted scrolls never fight:
  a new request retargets from wherever the page is right now, keeping the
  motion continuous. User input (wheel, touch, keys) cancels a cancellable
  run; a `lock` run (the hero hand-off) swallows input until it lands. */

type Run = { lock: boolean; resolve: () => void };

let raf = 0;
let run: Run | null = null;
let listening = false;

const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const easeOut = (u: number) => 1 - Math.pow(1 - u, 3);

export const isAutoScrolling = () => run !== null;

function settle() {
  cancelAnimationFrame(raf);
  const done = run;
  run = null;
  done?.resolve();
  window.dispatchEvent(new CustomEvent("autoscroll:end"));
}

export function cancelAutoScroll() {
  if (run && !run.lock) settle();
}

function listen() {
  if (listening) return;
  listening = true;
  const onInput = (event: Event) => {
    if (!run) return;
    if (run.lock) {
      if (event.cancelable) event.preventDefault();
      return;
    }
    settle();
  };
  const onKey = (event: KeyboardEvent) => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(event.key))
      onInput(event);
  };
  window.addEventListener("wheel", onInput, { passive: false });
  window.addEventListener("touchstart", onInput, { passive: false });
  window.addEventListener("touchmove", onInput, { passive: false });
  window.addEventListener("keydown", onKey);
}

/* `target` may be a function: it is re-read every frame, so the run still
  lands exactly if layout shifts mid-flight (a menu closing, images loading). */
export function scrollToY(
  target: number | (() => number | null),
  { lock = false, duration }: { lock?: boolean; duration?: number } = {},
): Promise<void> {
  listen();
  const resolveTo = () => {
    const raw = typeof target === "function" ? target() : target;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return Math.max(0, Math.min(max, Math.round(raw ?? window.scrollY)));
  };
  const to = resolveTo();
  const interrupted = run !== null;
  if (run) {
    cancelAnimationFrame(raf);
    run.resolve();
  }
  const from = window.scrollY;
  const dist = Math.abs(to - from);
  if (dist < 1) {
    run = null;
    window.scrollTo({ top: to, behavior: "instant" });
    return Promise.resolve();
  }
  /* Long jumps take a little longer, but never drag. */
  const dur = duration ?? Math.min(1150, Math.max(480, 380 + Math.sqrt(dist) * 9));
  /* Retargeting mid-flight: the page is already moving, so don't ease in
    again (that reads as a stall) — ease out from the current position. */
  const ease = interrupted ? easeOut : easeInOut;
  const t0 = performance.now();
  return new Promise<void>((resolve) => {
    run = { lock, resolve };
    window.dispatchEvent(new CustomEvent("autoscroll:start"));
    const step = (now: number) => {
      const u = Math.min(1, (now - t0) / dur);
      window.scrollTo({ top: from + (resolveTo() - from) * ease(u), behavior: "instant" });
      if (u < 1) raf = requestAnimationFrame(step);
      else settle();
    };
    raf = requestAnimationFrame(step);
  });
}

/* Scroll offset for a home section. Work sits flush at the top (its stage
  is pinned and carries its own padding); other sections leave room for the
  floating header. */
export function sectionY(id: string): number | null {
  if (id === "top" || id === "") return 0;
  const el = document.getElementById(id);
  if (!el) return null;
  if (id === "practice" && window.innerWidth >= 1024) {
    const deck = el.querySelector(".practice-deck-scroll");
    if (deck) return deck.getBoundingClientRect().top + window.scrollY;
  }
  /* V1 lands at the footer; the V2 wizard begins at the section top. */
  if (id === "contact" && el.closest(".v2-scope")) {
    const top = el.getBoundingClientRect().top + window.scrollY;
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
    return top - margin;
  }
  if (id === "contact")
    return document.documentElement.scrollHeight - window.innerHeight;
  const top = el.getBoundingClientRect().top + window.scrollY;
  /* V2's rail choreography only settles a full viewport down — land past
    it, never mid-transition. */
  if (id === "work")
    return el.closest(".v2-scope") ? Math.max(top, window.innerHeight) : top;
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  return top - pad;
}
