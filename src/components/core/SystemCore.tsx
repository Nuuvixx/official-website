"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight } from "@phosphor-icons/react";
import type { CoreEngine, CoreFrame, ScreenPoint } from "./core-engine";
import { kick as kickClock, smoothScrollActive, subscribe, type Frame } from "@/components/motion/conductor";
import { coreEntryScroll, coreExitScroll, windowProgress } from "@/components/motion/signal";
import { drawPiece, placeHead, shapePiece, SignalHead, SignalPiece } from "@/components/motion/signal-parts";
import signalStyles from "@/components/motion/thread.module.css";
import { CHAPTERS, LAYERS, SIGNAL_EXIT_F, SIGNAL_ROUTE_END, chapterPosition, coreState, layerStatus } from "./core-timeline";
import styles from "./system-core.module.css";

/** Where the signal meets the model when the scene is not rendered (stills): canvas fractions. */
const FALLBACK_PORTS = {
  wide: { entry: { x: .65, y: .08 }, exit: { x: .79, y: .77 } },
  narrow: { entry: { x: .43, y: .05 }, exit: { x: .63, y: .42 } },
};

const COPY: Record<(typeof CHAPTERS)[number]["id"], { title: string; body: string; model: string }> = {
  gap: {
    title: "Most software stalls between the demo and delivery.",
    body: "A prototype can look finished and still fail at the seams: an integration that was never connected, a workflow that stops halfway, a check nobody ran.",
    model: "This walkthrough follows a sample system with five misaligned layers and two incomplete connections.",
  },
  assess: {
    title: "Take it apart before changing anything.",
    body: "We review the current build, the staging setup and the flows your first customers need, layer by layer, and record each finding with evidence.",
    model: "5 findings across 4 layers. Access has none.",
  },
  scope: {
    title: "Agree on what gets fixed.",
    body: "Not every finding is a blocker. Together we choose the issues to resolve, the deliverables, and how each fix will be checked. Layers without findings stay as they are.",
    model: "4 of 5 findings agreed as fixes; 1 logged as a known risk. Access stays unchanged.",
  },
  repair: {
    title: "Reconnect what was left unfinished.",
    body: "We implement the agreed changes, connect the missing pieces and run focused checks on every flow we touch.",
    model: "4 fixes applied and both broken connections restored. The logged risk is left as agreed.",
  },
  verify: {
    title: "Check every layer again.",
    body: "Regression checks and boundary reviews run against the acceptance criteria agreed in scope. Anything still open is written down, not hidden.",
    model: "All 5 layers rechecked; the known risk is documented, not hidden.",
  },
  release: {
    title: "Hand over a system your team can ship.",
    body: "You receive the evidence, the remaining risks, and deployment and rollback notes. Release stays your decision, with the facts in front of you.",
    model: "The layers reassemble into one aligned system; the known risk travels with the handover notes.",
  },
};

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export default function SystemCore() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const stage = root.querySelector<HTMLElement>("[data-core-stage]")!;
    const canvas = root.querySelector<HTMLCanvasElement>("canvas")!;
    const chapters = [...root.querySelectorAll<HTMLElement>("[data-core-chapter]")];
    const railLinks = [...root.querySelectorAll<HTMLAnchorElement>("[data-core-rail] a")];
    const labels = [...root.querySelectorAll<HTMLElement>("[data-core-label]")];
    const labelStatus = labels.map(label => label.querySelector("span")!);
    // The signal's stretch on the stage: from the top edge (where the page line arrives) to the point
    // above the model where the scene's own line begins, and from the release ring to the bottom edge.
    const signalLayer = root.querySelector<SVGSVGElement>("[data-core-signal-path]")!;
    const pieceIn = signalLayer.querySelector<SVGGElement>("[data-piece='core-in']")!;
    const pieceOut = signalLayer.querySelector<SVGGElement>("[data-piece='core-out']")!;
    const signalHead = signalLayer.querySelector<SVGGElement>("[data-signal-head]")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const narrowQuery = window.matchMedia("(max-width: 730px)");

    let centres: number[] = [];
    let navHeight = 0;
    let coreTop = 0, coreBottom = 0, stageWidth = 1, stageHeight = 1;
    let lastSignal: CoreFrame["signal"] | null = null;
    let target = 0;
    let shown = 0;
    let pointerX = 0, pointerY = 0, pointerTX = 0, pointerTY = 0;
    let last = 0;
    let inView = false;
    let dirty = true;
    let active = -1;
    let engine: CoreEngine | null = null;
    let disposed = false;
    const statusText: (string | null)[] = labels.map(() => "");
    // Adaptive resolution: sample frame intervals while animating and step the pixel ratio down if slow.
    let slowFrames = 0, sampledFrames = 0;

    function measure() {
      navHeight = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navigation-height")) || 0;
      centres = chapters.map(chapter => {
        const rect = chapter.getBoundingClientRect();
        return rect.top + window.scrollY + rect.height / 2;
      });
      const box = root!.getBoundingClientRect();
      coreTop = box.top + window.scrollY;
      coreBottom = box.bottom + window.scrollY;
      stageWidth = stage.clientWidth || 1;
      stageHeight = stage.clientHeight || 1;
      dirty = true;
    }

    /** Inverse of chapterPosition: the scroll offset at which chapter position f is centred. */
    function scrollForChapter(f: number, viewportHeight: number) {
      if (centres.length < 2) return 0;
      const i = Math.min(centres.length - 2, Math.max(0, Math.floor(f)));
      const centre = centres[i] + (f - i) * (centres[i + 1] - centres[i]);
      return centre - navHeight - (viewportHeight - navHeight) / 2;
    }

    function paintSignal(scrollY: number, viewportHeight: number) {
      const ports = FALLBACK_PORTS[narrowQuery.matches ? "narrow" : "wide"];
      const live = engine && lastSignal;
      const entry: ScreenPoint = live ? lastSignal!.entry : { x: ports.entry.x * stageWidth, y: ports.entry.y * stageHeight };
      const exit: ScreenPoint = live ? lastSignal!.exit : { x: ports.exit.x * stageWidth, y: ports.exit.y * stageHeight };
      const inX = Number(root!.dataset.signalIn ?? ports.entry.x) * stageWidth;
      const outX = Number(root!.dataset.signalOut ?? ports.exit.x) * stageWidth;
      const n = (value: number) => value.toFixed(1);
      shapePiece(pieceIn, `M${n(inX)} -2 C${n(inX)} ${n(entry.y * .55)} ${n(entry.x)} ${n(entry.y * .45)} ${n(entry.x)} ${n(entry.y)}`);
      const bend = Math.min(70, Math.max(20, (stageHeight - exit.y) / 3));
      shapePiece(pieceOut, `M${n(exit.x)} ${n(exit.y)} C${n(exit.x)} ${n(exit.y + bend)} ${n(outX)} ${n(exit.y + bend)} ${n(outX)} ${n(exit.y + bend * 2)} L${n(outX)} ${n(stageHeight + 2)}`);

      // Same timeline as the page line (motion/signal.ts). The exit waits for the scene's own signal,
      // which follows the eased chapter position, so the two never run ahead of each other.
      const still = reduced.matches;
      const into = still ? 1 : windowProgress(scrollY, coreEntryScroll(coreTop, viewportHeight), coreTop - navHeight);
      const effective = shown < SIGNAL_EXIT_F ? Math.min(scrollY, scrollForChapter(shown, viewportHeight)) : scrollY;
      const out = still ? 1 : windowProgress(effective, scrollForChapter(SIGNAL_EXIT_F, viewportHeight), coreExitScroll(coreBottom, viewportHeight));
      drawPiece(pieceIn, into);
      drawPiece(pieceOut, out);
      const cursor = live ? lastSignal!.cursor : -1;
      let carrier: [SVGGElement, number] | null = null;
      if (!still && into > 0 && (into < 1 || cursor === 0)) carrier = [pieceIn, into];
      else if (!still && (out > 0 ? out < 1 : cursor >= SIGNAL_ROUTE_END)) carrier = [pieceOut, out];
      placeHead(signalHead, carrier?.[0], carrier ? carrier[1] : null);
    }

    function readTarget(scrollY = window.scrollY, height = window.innerHeight) {
      const stageCentre = scrollY + navHeight + (height - navHeight) / 2;
      target = chapterPosition(stageCentre, centres);
    }

    function paintDom(f: number) {
      const index = Math.min(CHAPTERS.length - 1, Math.max(0, Math.round(f)));
      if (index !== active) {
        active = index;
        root!.dataset.chapter = CHAPTERS[index].id;
        railLinks.forEach((link, i) => {
          if (i === index) link.setAttribute("aria-current", "step");
          else link.removeAttribute("aria-current");
        });
      }
      // Narrow screens stack text under the scene, so off-centre chapters fade out sooner.
      const falloff = narrowQuery.matches ? 1.9 : 1.1;
      chapters.forEach((chapter, i) => {
        chapter.style.setProperty("--focus", Math.max(0, 1 - Math.abs(f - i) * falloff).toFixed(3));
      });
    }

    function paintLabels(frame: CoreFrame) {
      lastSignal = frame.signal;
      const progress = frame.signal.progress.toFixed(3);
      if (root!.dataset.coreSignal !== progress) root!.dataset.coreSignal = progress;
      const layer = LAYERS[frame.signal.layer]?.id ?? "none";
      if (root!.dataset.signalLayer !== layer) root!.dataset.signalLayer = layer;
      const narrow = narrowQuery.matches;
      const stageWidth = stage.clientWidth;
      frame.anchors.forEach((anchor, i) => {
        const status = layerStatus(frame.state, i);
        const label = labels[i];
        if (status !== statusText[i]) {
          statusText[i] = status;
          if (status) labelStatus[i].textContent = status;
          label.dataset.status = status ?? "";
          label.dataset.state = !status ? "hidden" : /Verified/.test(status) ? "verified" : /finding|scope/.test(status) && !/No /.test(status) ? "finding" : "neutral";
        }
        const visible = Boolean(status) && anchor.visible;
        label.style.opacity = visible ? String(Math.min(1, (frame.state.explode - .45) * 4)) : "0";
        const x = narrow ? Math.min(anchor.x + 8, stageWidth - label.offsetWidth - 10) : anchor.x + 18;
        label.style.transform = `translate3d(${x.toFixed(1)}px, ${(anchor.y - label.offsetHeight / 2).toFixed(1)}px, 0)`;
      });
    }

    // Runs inside the shared conductor frame, after Lenis has moved the page, so the scene and the DOM
    // always describe the same scroll position. Returns true while the scene is still settling.
    function tick({ time: now, scrollY, viewportHeight }: Frame): boolean {
      if (!inView || document.hidden) { last = 0; return false; }
      const dt = last ? Math.min(.3, (now - last) / 1000) : 1 / 60;
      if (last && engine) {
        sampledFrames++;
        if (dt > .026) slowFrames++;
        if (sampledFrames >= 12) {
          // Reduce fill cost earlier on devices that miss most frames, including software WebGL.
          if (slowFrames >= 8 && engine.pixelRatio > .75) {
            engine.setPixelRatio(Math.max(.75, engine.pixelRatio - .25));
            dirty = true;
          }
          sampledFrames = slowFrames = 0;
        }
      }
      last = now;
      readTarget(scrollY, viewportHeight);
      const settleProgress = reduced.matches;
      if (settleProgress) shown = Math.round(target);
      // Lenis already eases wheel input, so the scene follows it more tightly to avoid double smoothing.
      else shown += (target - shown) * (1 - Math.exp(-dt / (smoothScrollActive() ? .06 : .12)));
      pointerX += (pointerTX - pointerX) * (1 - Math.exp(-dt / .25));
      pointerY += (pointerTY - pointerY) * (1 - Math.exp(-dt / .25));
      const moving = Math.abs(target - shown) > 1e-4 || Math.abs(pointerTX - pointerX) > 1e-3 || Math.abs(pointerTY - pointerY) > 1e-3;
      if (!moving && !settleProgress) shown = target;
      paintDom(settleProgress ? Math.round(target) : shown);
      if (engine && (moving || dirty)) {
        paintLabels(engine.update(shown, pointerX, pointerY, settleProgress ? CHAPTERS.length - 1 : shown));
        dirty = false;
      }
      paintSignal(scrollY, viewportHeight);
      if (!moving) last = 0;
      return moving;
    }

    function kick() {
      dirty = true;
      kickClock();
    }

    function resize() {
      measure();
      fitEngine();
      dirty = true;
      kick();
    }

    function fitEngine() {
      if (!engine) return;
      engine.resize(stage.clientWidth, stage.clientHeight, narrowQuery.matches ? "narrow" : "wide");
      // Publish where the signal meets the model, so the page line can arrive and leave there.
      const { entry, exit } = engine.signalPorts;
      const portIn = `${entry.x.toFixed(4)},${entry.y.toFixed(4)}`;
      const portOut = `${exit.x.toFixed(4)},${exit.y.toFixed(4)}`;
      if (root!.dataset.signalPortIn !== portIn) root!.dataset.signalPortIn = portIn;
      if (root!.dataset.signalPortOut !== portOut) root!.dataset.signalPortOut = portOut;
    }

    function pointer(event: PointerEvent) {
      if (reduced.matches) return;
      pointerTX = (event.clientX / window.innerWidth - .5) * 2;
      pointerTY = (event.clientY / window.innerHeight - .5) * 2;
      kick();
    }

    async function loadEngine() {
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      if (saveData || !webglAvailable()) {
        root!.dataset.engine = "poster";
        return;
      }
      root!.dataset.engine = "loading";
      try {
        performance.mark("core:import");
        const { createCoreEngine } = await import("./core-engine");
        performance.mark("core:imported");
        if (disposed) return;
        const narrow = narrowQuery.matches;
        const created = await createCoreEngine(canvas, {
          pixelRatio: Math.min(window.devicePixelRatio || 1, narrow ? 1.5 : 1.75),
          antialias: (window.devicePixelRatio || 1) < 2,
          detail: narrow ? "lite" : "full",
        });
        if (disposed) { created.dispose(); return; }
        engine = created;
        fitEngine();
        dirty = true;
        readTarget();
        shown = reduced.matches ? Math.round(target) : target;
        paintLabels(engine.update(shown, 0, 0, reduced.matches ? CHAPTERS.length - 1 : shown));
        paintSignal(window.scrollY, window.innerHeight);
        performance.mark("core:first-frame");
        dirty = false;
        root!.dataset.engine = "ready";
      } catch (error) {
        console.warn("System Core scene unavailable; showing the still image.", error);
        engine?.dispose();
        engine = null;
        root!.dataset.engine = "poster";
      }
    }

    function contextLost(event: Event) {
      event.preventDefault();
      engine?.dispose();
      engine = null;
      root!.dataset.engine = "poster";
    }

    measure();
    readTarget();
    shown = target;
    paintDom(shown);
    const unsubscribe = subscribe(tick);

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) kick();
    });
    visibility.observe(root);
    // Load the scene only once the visitor scrolls and the section is within about half a screen,
    // then wait for an idle moment. Initial page load never pays for three.js.
    let near = false;
    let scrolled = window.scrollY > 0;
    let requested = false;
    let idleHandle = 0;
    function maybeLoad() {
      if (requested || !near || !scrolled) return;
      requested = true;
      preload.disconnect();
      window.removeEventListener("scroll", firstScroll);
      const start = () => { void loadEngine().then(kick); };
      idleHandle = typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(start, { timeout: 600 }) : setTimeout(start, 120) as unknown as number;
    }
    function firstScroll() { scrolled = true; maybeLoad(); }
    const preload = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      maybeLoad();
    }, { rootMargin: "50% 0px" });
    preload.observe(root);
    window.addEventListener("scroll", firstScroll, { passive: true });

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    resizeObserver.observe(document.body);
    const onVisibility = () => { if (!document.hidden) { dirty = true; kick(); } };
    const onMotion = () => { dirty = true; kick(); };
    document.addEventListener("visibilitychange", onVisibility);
    reduced.addEventListener("change", onMotion);
    canvas.addEventListener("webglcontextlost", contextLost);
    if (finePointer) root.addEventListener("pointermove", pointer, { passive: true });

    return () => {
      disposed = true;
      unsubscribe();
      visibility.disconnect();
      preload.disconnect();
      window.removeEventListener("scroll", firstScroll);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idleHandle);
      clearTimeout(idleHandle);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      reduced.removeEventListener("change", onMotion);
      canvas.removeEventListener("webglcontextlost", contextLost);
      root.removeEventListener("pointermove", pointer);
      engine?.dispose();
      engine = null;
    };
  }, []);

  const initial = coreState(0);

  return (
    <section ref={rootRef} className={styles.core} id="system" aria-labelledby="core-gap-title" data-chapter="gap" data-engine="idle">
      <a className={styles.skip} href="#studio-labs">Skip the walkthrough <ArrowDown size={14} aria-hidden /></a>
      <div className={styles.stage} data-core-stage>
        {/* Stills rendered from the scene, one per chapter: shown without WebGL, with Save-Data, or until the
            scene loads. Only the current chapter's still is displayed, so lazy loading fetches just that one. */}
        {CHAPTERS.map(chapter => {
          const release = chapter.id === "release";
          return (
            <picture key={chapter.id} className={styles.poster} data-poster={chapter.id}>
              <source media="(max-width: 730px)" srcSet={`/cinema/core-${chapter.id}-mobile.webp`} width={release ? 500 : 780} height={release ? 998 : 1558} />
              <img src={`/cinema/core-${chapter.id}-wide.webp`} width={release ? 1280 : 1600} height={release ? 720 : 900} alt="" loading="lazy" decoding="async" />
            </picture>
          );
        })}
        <canvas className={styles.canvas} aria-hidden="true" />
        <ul className={styles.labels} aria-hidden="true">
          {LAYERS.map((layer, i) => (
            <li key={layer.id} data-core-label data-state="hidden" className={styles.label}>
              <b>{layer.name}</b>
              <span>{layerStatus(initial, i) ?? "Not yet reviewed"}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Chapter shortcuts remain available to keyboard and screen-reader users. */}
      {/* The signal's stretch on the stage: above the scene, beneath the chapter copy that scrolls over it. */}
      <div className={styles.signal}>
        <svg className={signalStyles.layer} aria-hidden="true" focusable="false" data-core-signal-path>
          <SignalPiece name="core-in" />
          <SignalPiece name="core-out" />
          <SignalHead />
        </svg>
      </div>

      <div className={styles.hud}>
        <nav className={styles.rail} aria-label="System walkthrough chapters" data-core-rail>
          <ol>
            {CHAPTERS.map(chapter => (
              <li key={chapter.id}>
                <a href={`#core-${chapter.id}`}>{chapter.label}</a>
              </li>
            ))}
          </ol>
        </nav>
      </div>

      <ol className={styles.chapters}>
        {CHAPTERS.map((chapter, i) => {
          const copy = COPY[chapter.id];
          const Heading = i === 0 ? "h2" : "h3";
          return (
            <li key={chapter.id} id={`core-${chapter.id}`} className={styles.chapter} data-core-chapter>
              <div className={styles.card}>
                <p className={styles.step}><span aria-hidden>{String(i + 1).padStart(2, "0")}</span> {chapter.label}</p>
                <Heading id={`core-${chapter.id}-title`}>{copy.title}</Heading>
                <p>{copy.body}</p>
                <p className={styles.model}>{copy.model}</p>
                {chapter.id === "assess" && (
                  <ul className={styles.layerList} aria-label="Layers reviewed in this model">
                    {LAYERS.map(layer => <li key={layer.id}><b>{layer.name}</b> {layer.role}</li>)}
                  </ul>
                )}
                {chapter.id === "release" && (
                  <div className={styles.cardActions}>
                    <Link className={styles.primary} href="/studio/launch-rescue">See Launch &amp; Rescue <ArrowRight size={16} aria-hidden /></Link>
                    <Link className={styles.secondary} href="/studio/contact">Start a project inquiry <ArrowUpRight size={15} aria-hidden /></Link>
                  </div>
                )}
                {i === 0 && (
                  <p className={styles.hint}>Scroll to take the system apart <ArrowDown size={14} aria-hidden /></p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
