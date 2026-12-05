"use client";

import { useEffect, useRef, useState } from "react";
import type { CoreEngine } from "./core-engine";
import { PROCESS_STATES } from "./core-timeline";
import styles from "./process-core.module.css";

type Step = { step: string; title: string; description: string };

/** What the model shows at each core-timeline chapter position, in words. */
const LEGEND: Record<number, string> = {
  0: "Five misaligned layers with two unconnected links.",
  1: "Review complete: 5 findings across 4 layers. Access has none.",
  2: "4 findings agreed as fixes; 1 logged as a known risk.",
  3: "4 fixes applied and both broken links restored.",
  4: "Second review of all 5 layers; the known risk is documented.",
  5: "Handed over with evidence, the known risk and rollback notes.",
};

/**
 * Interactive, non-scrolling use of the System Core model: choosing a step moves the model to that
 * state. Every step's text stays visible; the model is an illustration of it, not the only carrier.
 */
export default function ProcessCore({ steps, states, className }: {
  steps: Step[];
  /** Model state (core-timeline chapter index) for each step, in order. */
  states: number[];
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const targetRef = useRef(states[0]);
  const kickRef = useRef<() => void>(() => {});

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const stage = root.querySelector<HTMLElement>("[data-process-stage]")!;
    const canvas = stage.querySelector("canvas")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let engine: CoreEngine | null = null;
    let shown = targetRef.current;
    let raf = 0, last = 0, idle = 0, disposed = false, inView = false;

    function tick(now: number) {
      raf = 0;
      if (!inView || document.hidden) { last = 0; return; }
      const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60;
      last = now;
      const target = targetRef.current;
      shown = reduced.matches ? target : shown + (target - shown) * (1 - Math.exp(-dt / .38));
      const moving = Math.abs(target - shown) > 1e-3;
      if (!moving) shown = target;
      if (engine) {
        const frame = engine.update(shown);
        if (root!.dataset.engine !== "ready") root!.dataset.engine = "ready";
        const progress = frame.signal.progress.toFixed(3);
        if (root!.dataset.coreSignal !== progress) root!.dataset.coreSignal = progress;
      }
      if (moving) raf = requestAnimationFrame(tick);
      else last = 0;
    }
    const kick = () => { if (!raf && inView && engine && !document.hidden) raf = requestAnimationFrame(tick); };
    kickRef.current = kick;

    async function load() {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2") || probe.getContext("webgl");
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      if (!gl || saveData) { root!.dataset.engine = "poster"; return; }
      try {
        const { createCoreEngine } = await import("./core-engine");
        const created = await createCoreEngine(canvas, { pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5), antialias: (window.devicePixelRatio || 1) < 2, detail: matchMedia("(max-width: 730px)").matches ? "lite" : "full", story: "process" });
        if (disposed) { created.dispose(); return; }
        engine = created;
        engine.resize(stage.clientWidth, stage.clientHeight, "centered");
        kick();
      } catch (error) {
        console.warn("Process model unavailable; showing the still image.", error);
        root!.dataset.engine = "poster";
      }
    }

    // Load after the visitor scrolls near the section, at idle time.
    let scrolled = window.scrollY > 0, near = false, requested = false;
    const maybeLoad = () => {
      if (requested || !scrolled || !near) return;
      requested = true;
      window.removeEventListener("scroll", onScroll);
      const start = () => { void load(); };
      idle = typeof window.requestIdleCallback === "function"
        ? window.requestIdleCallback(start, { timeout: 600 })
        : window.setTimeout(start, 120);
    };
    const onScroll = () => { scrolled = true; maybeLoad(); };
    const preload = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; maybeLoad(); }, { rootMargin: "40% 0px" });
    const visibility = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; kick(); });
    preload.observe(stage);
    visibility.observe(stage);
    window.addEventListener("scroll", onScroll, { passive: true });
    const resize = new ResizeObserver(() => { if (engine) { engine.resize(stage.clientWidth, stage.clientHeight, "centered"); kick(); } });
    resize.observe(stage);
    const lost = (event: Event) => { event.preventDefault(); engine?.dispose(); engine = null; root.dataset.engine = "poster"; };
    canvas.addEventListener("webglcontextlost", lost);
    document.addEventListener("visibilitychange", kick);
    reduced.addEventListener("change", kick);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
      clearTimeout(idle);
      visibility.disconnect();
      preload.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", kick);
      reduced.removeEventListener("change", kick);
      engine?.dispose();
      engine = null;
    };
  }, []);

  function choose(index: number, focus = false) {
    setActive(index);
    targetRef.current = states[index];
    kickRef.current();
    if (focus) buttonsRef.current[index]?.focus();
  }

  // Radio-group keyboard pattern: arrows move and select, Home/End jump.
  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = steps.length - 1;
    const next = { ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(next < 0 ? last : next > last ? 0 : next, true);
  }

  const chapter = PROCESS_STATES[states[active]].id;
  const release = chapter === "release";

  return (
    <div ref={rootRef} className={`${styles.process} ${className ?? ""}`} data-engine="idle">
      <ol className={styles.steps} role="radiogroup" aria-label="Engagement steps, shown in the model">
        {steps.map(({ step, title, description }, index) => (
          <li key={step} data-active={index === active || undefined} role="presentation">
            <span aria-hidden className={styles.number}>{step}</span>
            <h3>
              <button
                type="button"
                role="radio"
                aria-checked={index === active}
                tabIndex={index === active ? 0 : -1}
                ref={element => { buttonsRef.current[index] = element; }}
                onClick={() => choose(index)}
                onKeyDown={event => onKeyDown(event, index)}
              >{title}</button>
            </h3>
            <p>{description}</p>
          </li>
        ))}
      </ol>
      <figure className={styles.figure}>
        <div className={styles.stage} data-process-stage data-process-chapter={chapter}>
          {/* eslint-disable-next-line @next/next/no-img-element -- local renders match the selected scene state */}
          <img src={`/cinema/core-${chapter}-wide.webp`} width={release ? 1280 : 1600} height={release ? 720 : 900} alt="" loading="lazy" decoding="async" />
          <canvas aria-hidden="true" />
        </div>
        <figcaption>
          <span aria-live="polite">Example walkthrough. {LEGEND[states[active]]}</span>
        </figcaption>
      </figure>
    </div>
  );
}
