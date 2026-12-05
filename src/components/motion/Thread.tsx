"use client";

import { useEffect, useRef } from "react";
import { subscribe } from "./conductor";
import styles from "./thread.module.css";

/**
 * The homepage's continuous visual thread: one line of warm light that leaves the robot's light in
 * the hero, enters the System Core, runs past every Studio service and Labs project, and ends at
 * the gate in the closing landscape.
 *
 * Route points come from `data-thread="x,y"` attributes (fractions of each element's box,
 * `data-thread-narrow` on small screens). `data-thread-break` starts a new strand, so the line can
 * pass "through" the System Core instead of being drawn over it. Elements marked
 * `data-thread-node` receive `data-lit` as the light reaches them.
 *
 * Decorative only: hidden from assistive technology, absent without JavaScript, fully drawn and
 * static under reduced motion.
 */

interface Strand {
  lit: SVGPathElement;
  guide: SVGPathElement;
  total: number;
  /** Running maximum of y along the strand, sampled every few pixels of length. */
  ys: Float32Array;
  lengths: Float32Array;
  top: number;
  bottom: number;
  drawn: number;
}

const NS = "http://www.w3.org/2000/svg";

function catmullRom(points: { x: number; y: number }[]) {
  if (points.length < 2) return "";
  let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)},${c2x.toFixed(1)} ${c2y.toFixed(1)},${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export default function Thread() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const home = svg?.parentElement;
    if (!svg || !home) return;
    const group = svg.querySelector<SVGGElement>("[data-strands]")!;
    const head = svg.querySelector<SVGGElement>("[data-head]")!;
    const toneStops = [...svg.querySelectorAll<SVGStopElement>("[data-tone-stop]")];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = window.matchMedia("(max-width: 730px)");

    let strands: Strand[] = [];
    let nodes: { element: HTMLElement; y: number; lit: boolean }[] = [];
    let homeTop = 0;
    let lastHead = -1;
    let built = false;

    function build() {
      const box = home!.getBoundingClientRect();
      homeTop = box.top + window.scrollY;
      svg!.setAttribute("viewBox", `0 0 ${box.width.toFixed(0)} ${box.height.toFixed(0)}`);
      svg!.style.height = `${box.height}px`;

      const runs: { x: number; y: number }[][] = [];
      for (const element of home!.querySelectorAll<HTMLElement>("[data-thread]")) {
        const spec = (narrow.matches && element.dataset.threadNarrow) || element.dataset.thread!;
        const [fx, fy] = spec.split(",").map(Number);
        const rect = element.getBoundingClientRect();
        if (!rect.width && !rect.height) continue;
        const point = { x: rect.left - box.left + fx * rect.width, y: rect.top - box.top + fy * rect.height };
        if (!runs.length || element.hasAttribute("data-thread-break")) runs.push([]);
        runs[runs.length - 1].push(point);
      }

      group.replaceChildren();
      strands = runs.filter(run => run.length > 1).map(run => {
        const d = catmullRom(run);
        const guide = document.createElementNS(NS, "path");
        guide.setAttribute("d", d);
        guide.setAttribute("class", styles.guide);
        const lit = document.createElementNS(NS, "path");
        lit.setAttribute("d", d);
        lit.setAttribute("class", styles.lit);
        group.append(guide, lit);
        const total = lit.getTotalLength();
        const count = Math.max(2, Math.ceil(total / 6));
        const ys = new Float32Array(count + 1);
        const lengths = new Float32Array(count + 1);
        let max = -Infinity;
        for (let i = 0; i <= count; i++) {
          const length = (total * i) / count;
          max = Math.max(max, lit.getPointAtLength(length).y);
          ys[i] = max;
          lengths[i] = length;
        }
        lit.style.strokeDasharray = `${total} ${total}`;
        lit.style.strokeDashoffset = `${total}`;
        return { lit, guide, total, ys, lengths, top: ys[0], bottom: ys[count], drawn: -1 };
      });

      nodes = [...home!.querySelectorAll<HTMLElement>("[data-thread-node]")].map(element => {
        const rect = element.getBoundingClientRect();
        return { element, y: rect.top - box.top + rect.height / 2, lit: element.hasAttribute("data-lit") };
      });

      // Labs is lavender; everything else is warm. The gradient is in page coordinates.
      const labs = home!.querySelector<HTMLElement>("[data-thread-tone='labs']");
      if (labs && toneStops.length === 4) {
        const rect = labs.getBoundingClientRect();
        const start = (rect.top - box.top) / box.height;
        const end = (rect.bottom - box.top) / box.height;
        const offsets = [start - .015, start + .03, end - .03, end + .015].map(v => Math.min(1, Math.max(0, v)));
        toneStops.forEach((stop, i) => stop.setAttribute("offset", offsets[i].toFixed(4)));
      }
      svg!.querySelector("linearGradient")?.setAttribute("y2", box.height.toFixed(0));
      built = true;
      lastHead = -1;
      svg!.dataset.ready = "true";
    }

    function lengthAt(strand: Strand, y: number) {
      if (y <= strand.top) return 0;
      if (y >= strand.bottom) return strand.total;
      let lo = 0, hi = strand.ys.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (strand.ys[mid] < y) lo = mid + 1; else hi = mid;
      }
      return strand.lengths[lo];
    }

    function paint(headY: number) {
      let headPoint: DOMPoint | null = null;
      for (const strand of strands) {
        const length = lengthAt(strand, headY);
        if (Math.abs(length - strand.drawn) > .5) {
          strand.drawn = length;
          strand.lit.style.strokeDashoffset = `${(strand.total - length).toFixed(1)}`;
        }
        if (length > 0 && length < strand.total) headPoint = strand.lit.getPointAtLength(length);
      }
      if (headPoint) {
        head.style.opacity = "1";
        head.setAttribute("transform", `translate(${headPoint.x.toFixed(1)} ${headPoint.y.toFixed(1)})`);
      } else head.style.opacity = "0";
      for (const node of nodes) {
        const lit = headY >= node.y;
        if (lit !== node.lit) {
          node.lit = lit;
          node.element.toggleAttribute("data-lit", lit);
        }
      }
      const progress = strands.length ? (strands.reduce((sum, s) => sum + s.drawn, 0) / strands.reduce((sum, s) => sum + s.total, 0)).toFixed(3) : "0";
      if (svg!.dataset.progress !== progress) svg!.dataset.progress = progress;
    }

    const unsubscribe = subscribe(frame => {
      if (!built) return false;
      // The light leads at 62% of the viewport, slightly below centre where the eye rests while reading.
      const headY = reduced.matches ? Infinity : frame.scrollY + frame.viewportHeight * .62 - homeTop;
      if (headY === lastHead) return false;
      lastHead = headY;
      paint(headY);
      return false;
    });

    let pending = 0;
    const schedule = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => { build(); paint(reduced.matches ? Infinity : window.scrollY + window.innerHeight * .62 - homeTop); });
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(home);
    narrow.addEventListener("change", schedule);
    reduced.addEventListener("change", schedule);
    void document.fonts?.ready.then(schedule);

    return () => {
      unsubscribe();
      cancelAnimationFrame(pending);
      resize.disconnect();
      narrow.removeEventListener("change", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <svg ref={svgRef} className={styles.thread} aria-hidden="true" focusable="false" data-thread-svg>
      <defs>
        <linearGradient id="thread-tone" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000">
          <stop offset="0" stopColor="#ffbe73" />
          <stop data-tone-stop offset=".45" stopColor="#ffbe73" />
          <stop data-tone-stop offset=".5" stopColor="#c5b1e9" />
          <stop data-tone-stop offset=".6" stopColor="#c5b1e9" />
          <stop data-tone-stop offset=".65" stopColor="#ffbe73" />
          <stop offset="1" stopColor="#ffcf98" />
        </linearGradient>
        <radialGradient id="thread-glow">
          <stop offset="0" stopColor="#fff1d6" stopOpacity=".95" />
          <stop offset=".35" stopColor="#ffbe73" stopOpacity=".45" />
          <stop offset="1" stopColor="#ffbe73" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g data-strands />
      <g data-head className={styles.head} style={{ opacity: 0 }}>
        <circle r="9" fill="url(#thread-glow)" opacity=".7" />
        <circle r="2" fill="#fff4dd" />
      </g>
    </svg>
  );
}
