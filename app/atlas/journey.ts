import {
  makeTrails,
  type DestinationKey,
  type Position,
} from "../home-destinations";

type Scene = Awaited<ReturnType<typeof import("./scene").createScene>>;

export function createJourney(page: HTMLElement, initial: DestinationKey, enabled: boolean) {
  const world = page.querySelector<HTMLElement>(".world")!;
  const art = world.querySelector<HTMLElement>(".art")!;
  const traveller = world.querySelector<HTMLElement>(".traveller")!;
  const path = world.querySelector<SVGPathElement>(".trail")!;
  const trace = world.querySelector<SVGPathElement>(".walked")!;
  const hint = world.querySelector<SVGPathElement>(".preview-trail")!;
  const trails = makeTrails();

  let selected = initial;
  let hover: DestinationKey | null = null;
  let at: Position = trails.origin(initial);
  let trip: ReturnType<typeof trails.trip> | null = null;
  let started = 0;
  let face = 1;
  let observer: IntersectionObserver | undefined;
  let visible = false;
  let disposed = false;
  let frame: number | null = null;
  let previous = 0;
  let seconds = 0;
  let lastPaint = -Infinity;
  let scene: Scene | undefined;
  let loading: AbortController | undefined;
  let failed = false;

  function running() {
    return !disposed && visible && enabled && !document.hidden;
  }

  function renderFeet(phase = 0) {
    const { x, y, z } = at.point;
    const stride = Math.sin(phase);
    const height = selected === "home" && !trip ? 110 : 98;
    const style = traveller.style;
    style.setProperty("--x", x / 1536 * 100 + "%");
    style.setProperty("--y", y / 1024 * 100 + "%");
    style.setProperty("--up", (-z / height * 100).toFixed(2) + "%");
    style.setProperty("--leg", (stride * 16).toFixed(2) + "deg");
    style.setProperty("--heel", (-Math.max(0, stride) * 3.4).toFixed(2) + "%");
    style.setProperty("--toe", (-Math.max(0, -stride) * 3.4).toFixed(2) + "%");
    style.setProperty("--bob", (-Math.abs(stride) * 2.4).toFixed(2) + "%");
    style.setProperty("--face", String(face));
  }

  function preview(id: DestinationKey | null) {
    hover = id;
    if (trip || !id || id === selected) hint.removeAttribute("d");
    else hint.setAttribute("d", trails.trip(at, id).path);
    lastPaint = -Infinity;
  }

  function place(landed = false) {
    const goal = trails.origin(selected);
    if (!landed) face = goal.point.x < at.point.x ? -1 : 1;
    if (selected === "home") face = 1;
    at = goal;
    trip = null;
    page.classList.remove("walking");
    traveller.classList.toggle("landed", landed);
    path.removeAttribute("d");
    trace.removeAttribute("d");
    renderFeet();
    preview(hover);
  }

  function go(id: DestinationKey, animate: boolean) {
    // A navigation change can bring the map into view before the observer fires.
    if (animate && enabled && !visible && observer && !document.hidden) {
      const bounds = world.getBoundingClientRect();
      if (bounds.bottom > 0 && bounds.top < window.innerHeight) {
        visible = true;
        syncMotion();
      }
    }
    selected = id;
    preview(null);
    trip = trails.trip(at, id);
    if (!animate || !running() || !trip.length) {
      place();
      paint();
      return;
    }
    started = performance.now();
    traveller.classList.remove("landed");
    page.classList.add("walking");
    path.setAttribute("d", trip.path);
    trace.setAttribute("d", trip.path);
    trace.setAttribute("stroke-dasharray", "0 100");
    requestTick();
  }

  function walk(now: number) {
    if (!trip) return;
    const t = Math.max(0, Math.min(1, (now - started) / trip.duration));
    // Keep the middle of the walk at a steady speed, easing only at each end.
    const q = t < 0.16 ? t * t / 0.2688
      : t > 0.84 ? 1 - (1 - t) ** 2 / 0.2688
      : (t - 0.08) / 0.84;
    const oldX = at.point.x;
    at = trip.position(q);
    const dx = at.point.x - oldX;
    if (Math.abs(dx) > 0.18) face = dx < 0 ? -1 : 1;
    if (t === 1) {
      place(true);
      return;
    }
    renderFeet(q * trip.length * Math.PI / 18.5);
    trace.setAttribute("stroke-dasharray", (q * 100).toFixed(3) + " 100");
  }

  function paint() {
    if (!scene) return;
    try {
      scene.paint(seconds, selected, hover, at.point, !!trip);
      lastPaint = seconds;
    } catch {
      scene.dispose();
      scene = undefined;
      failed = true;
    }
  }

  function tick(now: number) {
    frame = null;
    if (!running()) return;
    seconds += Math.min(Math.max(0, (now - previous) / 1000), 0.08);
    previous = now;
    walk(now);
    if (seconds - lastPaint > 1 / 26) paint();
    requestTick();
  }

  function requestTick() {
    if (frame === null && (trip || scene) && running()) {
      frame = requestAnimationFrame(tick);
    }
  }

  async function loadScene() {
    if (scene || loading || failed || typeof AbortController === "undefined") return;
    const controller = new AbortController();
    loading = controller;
    const { signal } = controller;
    try {
      const { createScene } = await import("./scene");
      if (signal.aborted) return;
      const result = await createScene(world, signal);
      if (signal.aborted) {
        result.dispose();
        return;
      }
      scene = result;
      requestTick();
    } catch {
      // The illustrated map and walking routes work without the canvas effects.
      if (!signal.aborted) failed = true;
    } finally {
      if (loading === controller) loading = undefined;
    }
  }

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    loading?.abort();
    loading = undefined;
  }

  function syncMotion() {
    if (disposed) return;
    page.classList.toggle("sleeping", !visible || document.hidden);
    if (!running()) {
      stop();
      if (trip) {
        place();
        paint();
      }
      return;
    }
    previous = performance.now();
    lastPaint = -Infinity;
    void loadScene();
    requestTick();
  }

  function disturb(event: MouseEvent) {
    if (!running() || !scene || !event.detail || !(event.target instanceof Element)) return;
    if (event.target.closest("button,a,summary,.reader,.mast,.ending")) return;
    const bounds = art.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    if (x >= 0 && y >= 0 && x <= 1 && y <= 1) scene.disturb(x * 1536, y * 1024);
  }

  place();
  if (typeof IntersectionObserver !== "undefined" &&
      typeof requestAnimationFrame === "function" && typeof cancelAnimationFrame === "function") {
    observer = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      syncMotion();
    });
    observer.observe(world);
  }
  document.addEventListener("visibilitychange", syncMotion);
  page.addEventListener("click", disturb);
  syncMotion();

  return {
    go,
    preview,
    setMotion(on: boolean) {
      enabled = on;
      syncMotion();
    },
    dispose() {
      disposed = true;
      observer?.disconnect();
      document.removeEventListener("visibilitychange", syncMotion);
      page.removeEventListener("click", disturb);
      stop();
      scene?.dispose();
      scene = undefined;
      page.classList.remove("walking", "sleeping");
      for (const key of ["x", "y", "up", "leg", "heel", "toe", "bob", "face"]) {
        traveller.style.removeProperty("--" + key);
      }
      trace.removeAttribute("stroke-dasharray");
      traveller.classList.remove("landed");
      hint.removeAttribute("d");
      path.removeAttribute("d");
      trace.removeAttribute("d");
    },
  };
}
