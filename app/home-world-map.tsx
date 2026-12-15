"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { createJourney } from "./atlas/journey";
import { isDestination, type DestinationKey } from "./home-destinations";

function destinationFromHash(): DestinationKey {
  try {
    const id = decodeURIComponent(location.hash.slice(1));
    if (isDestination(id)) return id;
  } catch {
    // A malformed escape in an incoming link has no matching chapter.
  }
  return "home";
}

function scrollToMap() {
  window.scrollTo({ top: 0, behavior: "instant" });
}

function enhanceAtlas(page: HTMLElement) {
  const world = page.querySelector<HTMLElement>(".world")!;
  const header = page.querySelector<HTMLElement>(".mast")!;
  const main = page.querySelector<HTMLElement>("#main")!;
  const sections = main.querySelectorAll<HTMLElement>("section[data-section]");
  const links = page.querySelectorAll<HTMLAnchorElement>('a[href^="#"]');
  const announcer = page.querySelector<HTMLElement>(".announcer")!;
  const menu = page.querySelector<HTMLButtonElement>(".open-menu")!;
  const panel = page.querySelector<HTMLElement>(".links")!;
  const motion = page.querySelector<HTMLButtonElement>(".motion")!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const { signal } = events;
  const pathname = location.pathname;
  let current = destinationFromHash();
  let enabled = !reduced.matches;
  let flip: Animation | undefined;
  let journey: ReturnType<typeof createJourney> | undefined;

  function showChapter(id: DestinationKey) {
    page.dataset.current = id;
    for (const section of sections) section.hidden = section.dataset.section !== id;
    for (const link of links) {
      if (link.hash === `#${id}` && link.closest("nav")) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }

  function showMenu(open: boolean) {
    panel.hidden = !open;
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  function stopFlip() {
    if (flip) {
      flip.onfinish = null;
      flip.cancel();
    }
    flip = undefined;
    page.classList.remove("switching");
  }

  function setMotion(on: boolean) {
    enabled = on;
    page.classList.toggle("paused", !on);
    const label = on ? "Pause motion" : "Play motion";
    motion.setAttribute("aria-label", label);
    motion.querySelector("span")!.textContent = label;
    if (!on) stopFlip();
    journey?.setMotion(on);
  }

  function select(id: DestinationKey, moveIsland = true) {
    showMenu(false);
    if (current === id) {
      if (!moveIsland) stopFlip();
      scrollToMap();
      return;
    }

    // On phones the island changes rows when entering or leaving Home.
    const reorder = moveIsland && enabled && !document.hidden && page.clientWidth <= 880 &&
      (current === "home" || id === "home");
    const before = reorder ? world.getBoundingClientRect() : null;
    stopFlip();
    current = id;
    showChapter(id);
    scrollToMap();
    const heading = main.querySelector<HTMLElement>("section:not([hidden]) :is(h1,h2)");
    announcer.textContent = heading?.innerText.replace(/\s+/g, " ") ?? "";
    journey?.go(id, enabled);

    if (before && before.bottom > 0 && before.top < window.innerHeight && typeof world.animate === "function") {
      const delta = before.top - world.getBoundingClientRect().top;
      if (Math.abs(delta) <= 3) return;
      flip = world.animate(
        [{ transform: `translateY(${delta}px)` }, { transform: "none" }],
        { duration: 290, easing: "cubic-bezier(.2,.72,.2,1)" },
      );
      page.classList.add("switching");
      flip.onfinish = stopFlip;
    }
  }

  menu.addEventListener("click", () => showMenu(panel.hidden), { signal });
  page.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) {
      showMenu(false);
      menu.focus({ preventScroll: true });
    }
  }, { signal });
  function dismissOutside(event: Event) {
    if (!panel.hidden && event.target instanceof Node &&
        !panel.contains(event.target) && !menu.contains(event.target)) showMenu(false);
  }
  document.addEventListener("click", dismissOutside, { signal });
  document.addEventListener("focusin", dismissOutside, { signal });

  const skip = page.querySelector<HTMLAnchorElement>(".skip-link")!;
  skip.addEventListener("click", (event) => {
    if (modified(event)) return;
    event.preventDefault();
    main.focus();
  }, { signal });

  let preview: DestinationKey | null = null;
  for (const link of links) {
    const id = link.hash.slice(1);
    if (!isDestination(id)) continue;
    link.addEventListener("click", (event) => {
      if (modified(event)) return;
      if (location.hash !== link.hash) {
        try {
          history.pushState(null, "", link.hash);
        } catch {
          // Leave the native link active if the browser limits history writes.
          return;
        }
      }
      event.preventDefault();
      const keyboard = event.detail === 0;
      // Measure the final keyboard target without an intermediate map transform.
      select(id, !keyboard);
      if (keyboard && link.closest(".links,.spread,.stops")) {
        const target = link.closest(".stops")
          ? link
          : main.querySelector<HTMLAnchorElement>("section:not([hidden]) a") ?? main;
        target.focus({ preventScroll: true });
        const bounds = target.getBoundingClientRect();
        const clipped = bounds.top < header.getBoundingClientRect().bottom + 6 ||
          bounds.bottom > window.innerHeight - 6;
        if (clipped) {
          target.scrollIntoView({ block: "center", behavior: "instant" });
        }
      }
    }, { signal });

    if (!link.closest(".stops,.direct,.actions")) continue;
    const show = () => {
      preview = id;
      journey?.preview(id);
    };
    const clear = () => {
      if (preview !== id) return;
      preview = null;
      journey?.preview(null);
    };
    link.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") show();
    }, { signal });
    link.addEventListener("pointerleave", clear, { signal });
    link.addEventListener("focus", show, { signal });
    link.addEventListener("blur", clear, { signal });
  }

  function syncLocation() {
    if (location.pathname === pathname) select(destinationFromHash());
  }
  window.addEventListener("popstate", syncLocation, { signal });
  window.addEventListener("hashchange", syncLocation, { signal });
  motion.addEventListener("click", () => setMotion(!enabled), { signal });
  reduced.addEventListener("change", () => setMotion(!reduced.matches), { signal });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopFlip();
  }, { signal });

  page.classList.add("ready");
  showChapter(current);
  setMotion(enabled);
  // Undo native fragment scrolling after the full reading path collapses.
  if (location.hash) scrollToMap();
  const frame = location.hash && typeof requestAnimationFrame === "function"
    ? requestAnimationFrame(scrollToMap) : undefined;
  try {
    journey = createJourney(page, current, enabled);
  } catch {
    // Keep the static island and chapter navigation usable without graphics.
    motion.hidden = true;
    setMotion(false);
  }

  return () => {
    events.abort();
    if (frame !== undefined) cancelAnimationFrame(frame);
    stopFlip();
    journey?.dispose();
    showMenu(false);
    motion.hidden = false;
    motion.setAttribute("aria-label", "Pause motion");
    motion.querySelector("span")!.textContent = "Pause motion";
    announcer.textContent = "";
    page.classList.remove("ready", "paused");
    delete page.dataset.current;
    for (const section of sections) section.hidden = false;
    for (const link of links) link.removeAttribute("aria-current");
  };
}

function modified(event: MouseEvent) {
  return event.defaultPrevented || event.button !== 0 || event.metaKey ||
    event.ctrlKey || event.shiftKey || event.altKey;
}

export function WorldMap({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const page = root.current?.querySelector<HTMLElement>(".jcp.atlas");
    if (page) return enhanceAtlas(page);
  }, []);

  return (
    <div id="charlie-atlas" className="standalone" ref={root}>
      {children}
    </div>
  );
}
