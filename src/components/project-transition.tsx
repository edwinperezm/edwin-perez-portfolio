"use client";

import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { scrollToY, sectionY } from "@/lib/smooth-scroll";
import { useReducedMotion } from "@/lib/use-reduced-motion";

/* Page choreography for the whole site — one owner for every jump:

  Open a project (`a[data-project-open]`): the camera pushes into the card.
  Whatever it shows that instant is cloned in place, grows to fill the
  viewport, then slides off left, pushing the project hero in.

  Back from a project (any link to a home section): the exact reverse. The
  project's cover slides in from the left as the page pushes right; for
  Work it then shrinks back into that project's card in the reel; for any
  other section it carries on off to the right, revealing the section.

  Same-page section links on home: one scripted, interruptible scroll —
  rapid clicks retarget smoothly instead of fighting each other.

  Forward moves leftward, backward moves rightward. Not a dissolve. */

const EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
const PUSH_MS = 720;
const SLIDE_MS = 820;

const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
const frames = async (n: number) => {
  for (let i = 0; i < n; i++) await frame();
};

function cloneLive(media: HTMLElement) {
  const clone = media.cloneNode(true) as HTMLElement;
  /* Canvases clone blank — copy their current pixels. Videos resume from
    the same frame. */
  const srcCanvas = media.querySelectorAll("canvas");
  clone.querySelectorAll("canvas").forEach((c, i) => {
    const src = srcCanvas[i];
    if (!src) return;
    c.width = src.width;
    c.height = src.height;
    c.getContext("2d")?.drawImage(src, 0, 0);
  });
  const srcVideo = media.querySelectorAll("video");
  clone.querySelectorAll("video").forEach((v, i) => {
    const src = srcVideo[i];
    if (!src) return;
    v.currentTime = src.currentTime;
    v.muted = true;
    void v.play().catch(() => {});
  });
  clone.querySelectorAll("img").forEach((img) => {
    img.loading = "eager";
  });
  clone.removeAttribute("data-project-media");
  clone.removeAttribute("data-project-hero");
  Object.assign(clone.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    aspectRatio: "auto",
    margin: "0",
    borderRadius: "0",
  });
  return clone;
}

function makeCover(styles: Partial<CSSStyleDeclaration>) {
  const cover = document.createElement("div");
  cover.setAttribute("aria-hidden", "true");
  cover.dataset.pageCover = "";
  Object.assign(cover.style, {
    position: "fixed",
    left: "0px",
    top: "0px",
    width: "100vw",
    height: "100vh",
    overflow: "hidden",
    zIndex: "95",
    background: "var(--color-bg, #f8f7f4)",
    pointerEvents: "auto",
    willChange: "left, top, width, height, transform",
    ...styles,
  });
  document.body.appendChild(cover);
  return cover;
}

/* A home-section link: same origin, a home path ("/" or "/v2"), with a hash.
  Returns the section id plus which home world it belongs to. */
function homeHash(link: HTMLAnchorElement) {
  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin || !url.hash) return null;
  const base =
    url.pathname === "/"
      ? ""
      : url.pathname === "/v2" || url.pathname === "/v2/"
        ? "/v2"
        : url.pathname === "/v3" || url.pathname === "/v3/"
          ? "/v3"
          : null;
  if (base === null) return null;
  return {
    id: decodeURIComponent(url.hash.slice(1)),
    base,
    search: url.search,
  };
}

/* Scroll position on home that brings this project's card into the reel. */
function cardScrollY(card: HTMLElement) {
  const section = document.getElementById("work");
  const track = card.closest("ul");
  const viewport = track?.parentElement;
  const workTop = sectionY("work");
  if (!section || !track || !viewport || workTop === null) return workTop;
  const distance = track.offsetWidth - viewport.clientWidth;
  const travel = section.offsetHeight - window.innerHeight;
  if (distance <= 0 || travel <= 0) return workTop;
  const item = card.closest("li") ?? card;
  /* Center the card in the reel where possible (reel x = -p · distance). */
  const want = item.offsetLeft - (viewport.clientWidth - item.offsetWidth) / 2;
  const p = Math.max(0, Math.min(1, want / distance));
  return workTop + p * travel;
}

export function ProjectTransition() {
  const router = useRouter();
  const reduce = useReducedMotion();

  useEffect(() => {
    let running = false;

    const openProject = async (media: HTMLElement, href: string) => {
      const r = media.getBoundingClientRect();
      const radius = getComputedStyle(media).borderRadius;
      const cover = makeCover({
        left: `${r.left}px`,
        top: `${r.top}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
        borderRadius: radius,
        background: "var(--color-surface, #eee)",
      });
      cover.appendChild(cloneLive(media));
      try {
        /* 1 — the push: the card becomes the whole viewport. */
        await cover.animate(
          [
            {
              left: `${r.left}px`,
              top: `${r.top}px`,
              width: `${r.width}px`,
              height: `${r.height}px`,
              borderRadius: radius,
            },
            { left: "0px", top: "0px", width: "100vw", height: "100vh", borderRadius: "0px" },
          ],
          { duration: PUSH_MS, easing: EASE, fill: "forwards" },
        ).finished;
        /* 2 — swap the page underneath. No route view-transition: its
          sheet-lift snapshot paints above every layer and would wipe up
          over the cover. */
        await router.navigate({ href, viewTransition: false });
        window.scrollTo({ top: 0, behavior: "instant" });
        await frames(2);
        /* 3 — slide aside, pushing the project hero in. */
        const main = document.querySelector<HTMLElement>("main");
        const slide = cover.animate(
          [{ transform: "translateX(0)" }, { transform: "translateX(-100%)" }],
          { duration: SLIDE_MS, easing: EASE, fill: "forwards" },
        );
        main?.animate([{ transform: "translateX(38%)" }, { transform: "translateX(0)" }], {
          duration: SLIDE_MS,
          easing: EASE,
        });
        await slide.finished;
      } finally {
        cover.remove();
      }
    };

    const backHome = async (id: string, base: string, search: string) => {
      const homePath = base || "/";
      const homeUrl = `${homePath}${search}`;
      const navigationUrl = search ? `${homeUrl}#${id}` : homePath;
      const slug = window.location.pathname.match(/^\/(?:v[23]\/)?work\/([^/]+)/)?.[1];
      const hero = document.querySelector<HTMLElement>("[data-project-hero]");
      /* The intro sheet is for first arrivals, not for coming back. */
      try {
        sessionStorage.setItem("ep-intro", "1");
      } catch {
        /* optional */
      }

      if (reduce) {
        await router.navigate({ href: navigationUrl, viewTransition: false, resetScroll: false });
        history.replaceState(history.state, "", `${homeUrl}#${id}`);
        await frames(2);
        window.scrollTo({ top: sectionY(id) ?? 0, behavior: "instant" });
        return;
      }

      /* 1 — reverse of the open's last beat: the cover slides in from the
        left while the project page pushes right. */
      const cover = makeCover({ transform: "translateX(-100%)" });
      const art = document.createElement("div");
      Object.assign(art.style, { position: "absolute", inset: "0" });
      if (hero) art.appendChild(cloneLive(hero));
      cover.appendChild(art);
      try {
        const main = document.querySelector<HTMLElement>("main");
        main?.animate([{ transform: "translateX(0)" }, { transform: "translateX(38%)" }], {
          duration: SLIDE_MS,
          easing: EASE,
          fill: "forwards",
        });
        await cover.animate([{ transform: "translateX(-100%)" }, { transform: "translateX(0)" }], {
          duration: SLIDE_MS,
          easing: EASE,
          fill: "forwards",
        }).finished;

        /* 2 — swap to home underneath, already parked on the destination. */
        await router.navigate({ href: navigationUrl, viewTransition: false, resetScroll: false });
        history.replaceState(history.state, "", `${homeUrl}#${id}`);
        await frames(2);
        const card =
          id === "work" && slug
            ? document.querySelector<HTMLElement>(`a[data-project-open][href="${base}/work/${slug}"]`)
            : null;
        const y = card ? cardScrollY(card) : sectionY(id);
        window.scrollTo({ top: y ?? 0, behavior: "instant" });
        window.dispatchEvent(new CustomEvent("nav:intent", { detail: id }));
        /* Scroll-linked reel / rail settle on the next frames. */
        await frames(8);
        /* The reel measures itself after mount — re-park once it has. */
        if (card) window.scrollTo({ top: cardScrollY(card) ?? 0, behavior: "instant" });
        await frames(2);
        window.dispatchEvent(new CustomEvent("autoscroll:end"));

        const media = card?.querySelector<HTMLElement>("[data-project-media]");
        const r = media?.getBoundingClientRect();
        if (media && r && r.width > 0 && r.right > 0 && r.left < window.innerWidth) {
          /* 3a — Work: the reverse push — the cover shrinks back into the
            project's card, settling into the card's own framing. The cover
            still shows the project hero, which is cropped differently than
            the card image — handing off straight pops at the card edge.
            Instead the card's own live media is cloned on top and brought
            in as the box shrinks, so the pixels the cover lands on are the
            card's — removing it swaps identical pixels. */
          const cardArt = document.createElement("div");
          Object.assign(cardArt.style, { position: "absolute", inset: "0", opacity: "0" });
          cardArt.appendChild(cloneLive(media));
          cover.appendChild(cardArt);

          const pan = media.querySelector<HTMLElement>(".reel-image-pan");
          const panTransform = pan ? getComputedStyle(pan).transform : "none";
          const radius = getComputedStyle(media).borderRadius;
          cover.getAnimations().forEach((a) => a.cancel());
          cover.style.transform = "none";
          const shrink = cover.animate(
            [
              { left: "0px", top: "0px", width: "100vw", height: "100vh", borderRadius: "0px" },
              {
                left: `${r.left}px`,
                top: `${r.top}px`,
                width: `${r.width}px`,
                height: `${r.height}px`,
                borderRadius: radius,
              },
            ],
            { duration: PUSH_MS, easing: EASE, fill: "forwards" },
          );
          cardArt.animate([{ opacity: 0 }, { opacity: 1 }], {
            delay: PUSH_MS * 0.35,
            duration: PUSH_MS * 0.55,
            easing: "ease-out",
            fill: "forwards",
          });
          if (panTransform !== "none") {
            art.animate([{ transform: "none" }, { transform: panTransform }], {
              duration: PUSH_MS,
              easing: EASE,
              fill: "forwards",
            });
          }
          await shrink.finished;
          /* Re-park on the live rect — layout can drift a pixel while the
            box flies, and even that reads as a snap at the card edge. */
          const live = media.getBoundingClientRect();
          Object.assign(cover.style, {
            left: `${live.left}px`,
            top: `${live.top}px`,
            width: `${live.width}px`,
            height: `${live.height}px`,
            borderRadius: radius,
          });
        } else {
          /* 3b — any other section: carry on off to the right. */
          cover.getAnimations().forEach((a) => a.cancel());
          cover.style.transform = "translateX(0)";
          await cover.animate([{ transform: "translateX(0)" }, { transform: "translateX(100%)" }], {
            duration: SLIDE_MS,
            easing: EASE,
            fill: "forwards",
          }).finished;
        }
      } finally {
        cover.remove();
      }
    };

    const onClick = async (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;

      /* A transition owns the screen — swallow clicks until it lands. */
      if (running) {
        event.preventDefault();
        return;
      }

      const media = link.matches("[data-project-open]")
        ? link.querySelector<HTMLElement>("[data-project-media]")
        : null;
      const href = link.getAttribute("href");
      if (media && href && !reduce) {
        event.preventDefault();
        running = true;
        try {
          await openProject(media, href);
        } finally {
          running = false;
        }
        return;
      }

      const home = homeHash(link);
      if (home === null) return;
      const { id, base, search } = home;
      /* preventDefault only — React handlers on the link (e.g. closing the
        mobile menu) still run; router <Link>s skip prevented clicks. */
      event.preventDefault();

      const currentBase =
        window.location.pathname === "/"
          ? ""
          : window.location.pathname === "/v2" || window.location.pathname === "/v2/"
            ? "/v2"
            : window.location.pathname === "/v3" || window.location.pathname === "/v3/"
              ? "/v3"
              : null;
      const homePath = base || "/";

      if (currentBase !== null && currentBase === base) {
        if (sectionY(id) === null) return;
        history.replaceState(history.state, "", `${homePath}${search}#${id}`);
        window.dispatchEvent(new CustomEvent("nav:intent", { detail: id }));
        /* Give the click's own handlers (e.g. the mobile menu closing and
          un-pushing the page) a frame to settle the layout first. */
        await frame();
        if (reduce) {
          window.scrollTo({ top: sectionY(id) ?? 0, behavior: "instant" });
          window.dispatchEvent(new CustomEvent("autoscroll:end"));
        } else void scrollToY(() => sectionY(id));
        return;
      }

      running = true;
      try {
        await backHome(id, base, search);
      } finally {
        running = false;
      }
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [reduce, router]);

  return null;
}
