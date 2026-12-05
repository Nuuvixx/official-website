"use client";

import { useEffect, useRef } from "react";
import { subscribe } from "./conductor";
import styles from "./thread.module.css";

type RunName = "studio" | "labs" | "workbench";

export function SignalRun({ name }: { name: RunName }) {
  return (
    <svg className={styles.run} data-signal-run={name} aria-hidden="true" focusable="false">
      <path data-signal-guide pathLength="1" />
      <path data-signal-trace pathLength="1" />
      <path data-signal-tip pathLength="1" />
    </svg>
  );
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** The same native scroll position drives the artwork, the Core and the pinned landscape.
 * Straight gutter runs use cached section bounds. The spatial handoff at Studio is measured from
 * the final 3D output port, then concealed in the floor's fade before reappearing outside the copy.
 */
export default function Thread() {
  const marker = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const status = marker.current;
    const home = status?.parentElement;
    const core = home?.querySelector<HTMLElement>("#system");
    const closing = home?.querySelector<HTMLElement>("[aria-labelledby='closing-heading']");
    const studio = home?.querySelector<HTMLElement>("#studio-labs > :not(svg)");
    if (!status || !home || !core || !closing || !studio) return;

    const sites = [...home.querySelectorAll<SVGSVGElement>("[data-signal-run]")];
    const nodes = [...home.querySelectorAll<HTMLElement>("[data-thread-node]")];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const runs: { element: SVGSVGElement; top: number; end: number; progress: number }[] = [];
    let landmarks: { element: HTMLElement; y: number; lit: boolean }[] = [];
    let end = 1;
    let start = 0;
    let viewport = -1;
    let previous = -1;
    let pending = 0;
    let disposed = false;

    function paint(scroll: number, height: number) {
      const cursor = reduced.matches ? Infinity : scroll + height * .62;
      if (cursor === previous && height === viewport) return;
      previous = cursor;
      viewport = height;

      for (const run of runs) {
        const progress = clamp((cursor - run.top) / Math.max(1, run.end - run.top));
        if (Math.abs(run.progress - progress) < .001 && progress !== 0 && progress !== 1) continue;
        if (run.progress === progress) continue;
        run.progress = progress;
        run.element.style.setProperty("--signal", progress.toFixed(3));
      }
      for (const node of landmarks) {
        const lit = cursor >= node.y;
        if (node.lit === lit) continue;
        node.lit = lit;
        node.element.toggleAttribute("data-lit", lit);
      }
      status!.dataset.progress = clamp((cursor - start) / end).toFixed(3);
    }

    function measure() {
      if (disposed) return;
      const scroll = window.scrollY;
      const width = home!.clientWidth;
      const frameEdge = (width - studio!.clientWidth) / 2;
      const gutter = Math.max(7, frameEdge - 13);
      home!.style.setProperty("--signal-reach", `${frameEdge - gutter}px`);
      const projected = Number(core!.dataset.signalExit ?? (width <= 730 ? .53 : .72));
      const exit = width * clamp(projected);
      const homeRect = home!.getBoundingClientRect();
      const closingRect = closing!.getBoundingClientRect();
      const roadEntry = parseFloat(getComputedStyle(closing!).getPropertyValue("--road-entry"));
      // The workbench trace has reached the occluded seam at the instant the painted road starts.
      const roadHandoff = closingRect.top + scroll - window.innerHeight * .38 + closingRect.height * roadEntry;
      start = homeRect.top + scroll;
      end = closingRect.top - homeRect.top + closingRect.height * .88;

      const laboratory = sites.find(element => element.dataset.signalRun === "labs")?.getBoundingClientRect();
      const studioRect = studio!.getBoundingClientRect();
      runs.length = 0;
      for (const element of sites) {
        const parent = element.parentElement!.getBoundingClientRect();
        const isStudio = element.dataset.signalRun === "studio";
        const height = isStudio && laboratory ? laboratory.top - parent.top : parent.height;
        const curve = Math.max(24, Math.min(85, studioRect.top - parent.top - 10));
        const d = isStudio
          ? `M${exit} 0 C${exit} ${curve * .65} ${gutter} ${curve * .22} ${gutter} ${curve} V${height}`
          : `M${gutter} 0 V${height}`;
        element.setAttribute("viewBox", `0 0 ${width} ${height}`);
        element.style.height = `${height}px`;
        element.style.setProperty("--signal", "0");
        for (const path of element.querySelectorAll("path")) path.setAttribute("d", d);
        const top = parent.top + scroll;
        const end = element.dataset.signalRun === "workbench" ? roadHandoff : top + height;
        runs.push({ element, top, end, progress: -1 });
      }
      landmarks = nodes.map(element => {
        const rect = element.getBoundingClientRect();
        return { element, y: rect.top + scroll + rect.height / 2, lit: element.hasAttribute("data-lit") };
      });
      previous = -1;
      paint(scroll, window.innerHeight);
      status!.dataset.ready = "true";
    }

    const schedule = () => {
      if (disposed || pending) return;
      pending = requestAnimationFrame(() => { pending = 0; measure(); });
    };
    const unsubscribe = subscribe(frame => paint(frame.scrollY, frame.viewportHeight));
    const resize = new ResizeObserver(schedule);
    resize.observe(home);
    resize.observe(studio);
    const port = new MutationObserver(schedule);
    port.observe(core, { attributes: true, attributeFilter: ["data-signal-exit"] });
    reduced.addEventListener("change", schedule);
    void document.fonts.ready.then(schedule);
    schedule();

    return () => {
      disposed = true;
      cancelAnimationFrame(pending);
      unsubscribe();
      resize.disconnect();
      port.disconnect();
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return <div ref={marker} data-signal-clock hidden aria-hidden="true" />;
}
