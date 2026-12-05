// One clock for every scroll-linked effect on the site.
//
// Ownership:
// - Lenis (desktop, fine pointer, motion allowed) interpolates wheel scrolling. Native scrolling is
//   untouched for touch, keyboard, anchors, find-in-page and reduced motion.
// - This conductor runs the single requestAnimationFrame loop. It advances Lenis, then writes
//   one progress value per DOM scene (`--p` and `data-state`), then calls subscribers such as the
//   System Core renderer and the homepage thread in the same frame, so DOM and canvas never drift.
// - CSS owns everything else (hover, focus, transitions) and reads the progress values.
// The loop stops as soon as nothing is moving; scroll, wheel and resize events restart it.

import type Lenis from "lenis";

export interface Frame {
  time: number;
  /** Seconds since the previous frame, capped at 0.1. */
  dt: number;
  scrollY: number;
  viewportHeight: number;
}

/** Return true to request another frame. */
export type Subscriber = (frame: Frame) => boolean | void;

interface Scene {
  element: HTMLElement;
  mode: "cover" | "enter" | "exit";
  states: [string, number][];
  top: number;
  height: number;
  last: number;
  state: string;
  entered: boolean;
}

const subscribers = new Set<Subscriber>();
let scenes: Scene[] = [];
let lenis: Lenis | null = null;
let raf = 0;
let last = 0;
let idleFrames = 0;
let lastScrollY = -1;
let measured = false;
let scrollingFlag = false;

function parseStates(value: string | undefined): [string, number][] {
  if (!value) return [];
  return value.split(",").map(entry => {
    const [name, at] = entry.split(":");
    return [name.trim(), Number(at)] as [string, number];
  }).sort((a, b) => a[1] - b[1]);
}

/** Re-read every `[data-scene]` element. Call after navigation. */
export function collectScenes(root: ParentNode = document) {
  scenes = [...root.querySelectorAll<HTMLElement>("[data-scene]")].map(element => ({
    element,
    mode: (element.dataset.scene as Scene["mode"]) || "cover",
    states: parseStates(element.dataset.sceneStates),
    top: 0,
    height: 0,
    last: -1,
    state: "",
    entered: element.hasAttribute("data-entered"),
  }));
  measure();
}

/** Cache document offsets so the frame loop never reads layout. */
export function measure() {
  const y = window.scrollY;
  for (const scene of scenes) {
    const rect = scene.element.getBoundingClientRect();
    scene.top = rect.top + y;
    scene.height = rect.height;
    scene.last = -1;
  }
  measured = true;
  lastScrollY = -1;
  kick();
}

function progress(scene: Scene, scrollY: number, viewport: number) {
  // cover: 0 when the top enters at the bottom of the viewport, 1 when the bottom reaches the bottom
  //        of the viewport (the end of any sticky stage inside it).
  // enter: 0 when the top enters, 1 when the top reaches the top of the viewport.
  // exit:  0 while the top is at or below the top of the viewport, 1 when the bottom leaves it.
  let p: number;
  if (scene.mode === "enter") p = (scrollY + viewport - scene.top) / viewport;
  else if (scene.mode === "exit") p = (scrollY - scene.top) / Math.max(1, scene.height);
  else p = (scrollY + viewport - scene.top) / Math.max(1, scene.height);
  return p < 0 ? 0 : p > 1 ? 1 : p;
}

function paintScenes(scrollY: number, viewport: number) {
  for (const scene of scenes) {
    const p = progress(scene, scrollY, viewport);
    if (Math.abs(p - scene.last) < 1e-4) continue;
    scene.last = p;
    scene.element.style.setProperty("--p", p.toFixed(4));
    // Marks the first arrival, so a scene can defer loading what it only needs once seen.
    if (p > 0 && !scene.entered) {
      scene.entered = true;
      scene.element.setAttribute("data-entered", "");
    }
    if (scene.states.length) {
      let state = scene.states[0][0];
      for (const [name, at] of scene.states) if (p >= at) state = name;
      if (state !== scene.state) {
        scene.state = state;
        scene.element.dataset.state = state;
      }
    }
  }
}

function loop(time: number) {
  raf = 0;
  if (document.hidden) { last = 0; return; }
  const dt = last ? Math.min(.1, (time - last) / 1000) : 1 / 60;
  last = time;
  lenis?.raf(time);
  const scrollY = window.scrollY;
  const viewportHeight = window.innerHeight;
  if (!measured) measure();
  if (scrollY !== lastScrollY) {
    lastScrollY = scrollY;
    paintScenes(scrollY, viewportHeight);
  }
  let busy = Boolean(lenis?.isScrolling);
  if (busy !== scrollingFlag) {
    scrollingFlag = busy;
    document.documentElement.toggleAttribute("data-scrolling", busy);
  }
  const frame: Frame = { time, dt, scrollY, viewportHeight };
  for (const subscriber of subscribers) if (subscriber(frame)) busy = true;
  idleFrames = busy ? 0 : idleFrames + 1;
  if (busy || idleFrames < 3) raf = requestAnimationFrame(loop);
  else last = 0;
}

export function kick() {
  if (!raf && typeof window !== "undefined" && !document.hidden) raf = requestAnimationFrame(loop);
}

export function subscribe(subscriber: Subscriber) {
  subscribers.add(subscriber);
  kick();
  return () => { subscribers.delete(subscriber); };
}

export function setLenis(instance: Lenis | null) {
  lenis = instance;
  document.documentElement.dataset.smoothScroll = instance ? "on" : "off";
  kick();
}

/**
 * Native scroll events arrive here. While Lenis is easing it ignores them, so a jump made by anything
 * else (an anchor, find-in-page, the chapter rail, a script) would be pulled back to the old target.
 * Any position Lenis did not write itself is adopted immediately instead.
 */
export function onNativeScroll() {
  if (lenis && lenis.isScrolling === "smooth" && Math.abs(window.scrollY - lenis.animatedScroll) > 2) {
    lenis.scrollTo(window.scrollY, { immediate: true, force: true });
  }
  kick();
}

export function smoothScrollActive() {
  return lenis !== null;
}
