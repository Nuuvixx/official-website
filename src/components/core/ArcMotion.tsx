"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { kick, subscribe, type Frame } from "@/components/motion/conductor";
import { clamp01, coreEntryScroll, coreExitScroll, windowProgress } from "@/components/motion/signal";
import { drawPiece, placeHead, shapePiece } from "@/components/motion/signal-parts";
import styles from "./system-core.module.css";

const hold = (index: number) => .07 + .172 * index;
const rest = .029; // Half of each stationary inspection interval, in scroll progress.
function smooth(value: number) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

/** Signed distance along the rail, in units of one fully offstage composition. */
function position(index: number, p: number, last: number, approach: number) {
  // The opening composition arrives while the hero is still leaving the viewport.
  if (index === 0 && p <= 0) return 1 - smooth((p - approach) / -approach);
  const centre = hold(index);
  if (index > 0 && p < centre - rest) {
    const start = hold(index - 1) + rest;
    return 1 - smooth((p - start) / (centre - rest - start));
  }
  if (p <= centre + rest || index === last) return 0;
  const departure = centre + rest;
  const arrival = hold(index + 1) - rest;
  return -smooth((p - departure) / (arrival - departure));
}

export default function ArcMotion({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current!;
    const stage = root.querySelector<HTMLElement>("[data-core-stage]")!;
    const visuals = [...root.querySelectorAll<HTMLImageElement>("[data-arc-visual]")];
    const ids = visuals.map(image => image.dataset.arcVisual!);
    const captions = [...root.querySelectorAll<HTMLElement>("[data-arc-copy]")];
    const actions = root.querySelector<HTMLElement>("[data-arc-actions]")!;
    const route = root.querySelector<SVGSVGElement>("[data-core-signal-path]")!;
    const inlet = route.querySelector<SVGGElement>("[data-piece='core-in']")!;
    const outlet = route.querySelector<SVGGElement>("[data-piece='core-out']")!;
    const rail = route.querySelector<SVGGElement>("[data-piece='arc']")!;
    const head = route.querySelector<SVGGElement>("[data-signal-head]")!;
    const track = route.querySelector<SVGPathElement>("[data-arc-track]")!;
    const halo = route.querySelector<SVGPathElement>("[data-arc-halo]")!;
    const milestones = [...route.querySelectorAll<SVGGElement>("[data-arc-milestone]")]
      .map(node => ({ node, at: 0, along: 0 }));
    const final = milestones[milestones.length - 1];
    const motion = matchMedia("(prefers-reduced-motion: no-preference) and (min-height: 500px)");
    let top = 0, height = 0, start = 0, span = 1, travel = 0, rise = 0;
    let fadeIn = .48, fadeOut = .48;
    let desktop = false;
    let firstEase = 0;
    let lastArrival = NaN;
    let lastY = NaN;
    let inView = true;
    const previous = visuals.map(() => NaN);

    function measure() {
      root.dataset.arcMode = motion.matches ? "motion" : "static";
      if (!motion.matches) {
        for (const visual of visuals) visual.style.removeProperty("transform");
        for (const caption of captions) caption.style.removeProperty("opacity");
        actions.inert = false;
        delete root.dataset.chapter;
      }
      const width = stage.clientWidth;
      height = stage.clientHeight;
      route.setAttribute("viewBox", `0 0 ${width} ${height}`);
      const box = root.getBoundingClientRect();
      top = box.top + window.scrollY;
      const stageStyle = getComputedStyle(stage);
      const inset = parseFloat(stageStyle.top) || 0;
      desktop = stageStyle.getPropertyValue("--arc-desktop").trim() === "1";
      start = top - inset;
      span = Math.max(1, box.height - height);
      const halfArt = visuals[0].offsetWidth / 2;
      const artCentre = desktop && motion.matches ? visuals[0].offsetLeft : width / 2;
      travel = Math.max(artCentre, width - artCentre) + halfArt + 8;
      fadeIn = fadeOut = .48;
      if (desktop && motion.matches) {
        // Clear the editorial column before the departing illustration crosses it.
        const copyLeft = captions[0].offsetLeft;
        const copyRight = copyLeft + captions[0].offsetWidth;
        const clearance = 12;
        fadeOut = Math.max(.01, (artCentre - halfArt - copyRight - clearance) / travel);
        fadeIn = Math.max(.01, 1 - (artCentre + halfArt - copyLeft + clearance) / travel);
      }
      rise = Math.min(height * .065, 55);
      const entry = Number(root.dataset.signalIn ?? (width <= 730 ? .43 : .65)) * width;
      const exit = Number(root.dataset.signalOut ?? .8) * width;
      const left = width * .04, right = width - left;
      let path: string;
      let straightLength = 0;
      // Both endpoints are fixed in the scene. Thread supplies the actual tower and Studio gutters.
      if (desktop) {
        const bendHeight = motion.matches ? height : Math.min(height, window.innerHeight);
        const railY = motion.matches ? height * .84 : height - 38;
        const edgeY = railY + bendHeight * .026;
        const straightX = width * .15;
        const run = Math.min(width * .075, bendHeight * .16);
        const endX = exit - run;
        const drop = height - railY;
        const tangent = .14;
        const handle = (straightX - left) / 3;
        straightLength = endX - straightX;
        path = `M ${left} ${edgeY} C ${left + handle} ${edgeY - handle * tangent} ${straightX - handle} ${railY} ${straightX} ${railY} H ${endX}`;

        const margin = Math.min(left * .36, 36);
        const sweep = Math.min(width * .075, 104);
        const shoulderX = margin + sweep;
        const shoulderY = bendHeight * .135;
        const shoulderDrop = bendHeight * .068;
        const turnY = edgeY - bendHeight * .23;
        const turnHandle = (left - margin) * .62;
        shapePiece(inlet, `M ${entry} 0
          C ${entry} ${bendHeight * .083} ${shoulderX + sweep * 1.6} ${shoulderY - shoulderDrop * 1.6} ${shoulderX} ${shoulderY}
          C ${margin} ${shoulderY + shoulderDrop} ${margin} ${turnY - bendHeight * .2} ${margin} ${turnY}
          C ${margin} ${edgeY - bendHeight * .085} ${left - turnHandle} ${edgeY + turnHandle * tangent} ${left} ${edgeY}`);
        shapePiece(outlet, `M ${endX} ${railY} C ${endX + run * .58} ${railY} ${exit} ${railY + drop * .52} ${exit} ${height}`);
      } else {
        const centreY = motion.matches ? height * (width < 600 ? .705 : .735) : height - 55;
        const edgeY = centreY + rise;
        const elbow = Math.min(36, left * .65);
        const shoulder = Math.min(height * .016, 12);
        path = `M ${left} ${edgeY} Q ${width / 2} ${centreY - rise} ${right} ${edgeY}`;
        shapePiece(inlet, `M ${entry} 0 C ${entry} ${shoulder} ${left - elbow} 0 ${left - elbow} ${shoulder * 2} V ${edgeY - elbow} Q ${left - elbow} ${edgeY + elbow * .14} ${left} ${edgeY}`);
        shapePiece(outlet, `M ${right} ${edgeY} Q ${right + elbow} ${edgeY + elbow * .14} ${right + elbow} ${edgeY + elbow} C ${right + elbow} ${edgeY + (height - edgeY) * .58} ${exit} ${height - elbow} ${exit} ${height}`);
      }
      for (const line of [track, halo]) line.setAttribute("d", path);
      shapePiece(rail, path);

      if (desktop) {
        const line = rail.children[1] as SVGPathElement;
        const length = line.getTotalLength();
        const milestoneRun = straightLength * .935;
        for (const [index, milestone] of milestones.entries()) {
          const distance = length - milestoneRun * (1 - index / (milestones.length - 1));
          const point = line.getPointAtLength(distance);
          milestone.node.setAttribute("transform", `translate(${point.x} ${point.y})`);
          milestone.along = distance / length;
          // Match the chapter's centred pose, including native whole-pixel scroll rounding.
          milestone.at = Math.floor(start + hold(index) * span);
        }
        const [first, second] = milestones;
        const approachRate = first.along / (first.at - start);
        const chapterRate = (second.along - first.along) / (second.at - first.at);
        firstEase = 1 - clamp01(chapterRate / approachRate);
      }
      lastY = NaN;
      lastArrival = NaN;
      previous.fill(NaN);
      paint({ scrollY: window.scrollY, viewportHeight: window.innerHeight });
      kick();
    }

    function paint({ scrollY, viewportHeight }: Pick<Frame, "scrollY" | "viewportHeight">) {
      if (lastY === scrollY) return;
      lastY = scrollY;
      if (!motion.matches) {
        for (const piece of [inlet, rail, outlet]) drawPiece(piece, 1);
        if (desktop) {
          for (const { node } of milestones) node.setAttribute("data-lit", "");
          final.node.style.removeProperty("--milestone-arrival");
        }
        placeHead(head, null, null);
        return;
      }
      const progress = (scrollY - start) / span;
      let current = 0;
      let nearest = Infinity;
      const approach = (Math.max(0, top - viewportHeight * .9) - start) / span;
      for (let i = 0; i < visuals.length; i++) {
        const distance = position(i, progress, visuals.length - 1, approach);
        const proximity = Math.abs(progress - hold(i));
        if (proximity < nearest) { current = i; nearest = proximity; }
        if (distance === previous[i]) continue;
        previous[i] = distance;
        const x = distance * travel;
        const y = rise * distance ** 2;
        visuals[i].style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0) perspective(1400px) rotateY(${(-3 - distance * 4).toFixed(2)}deg) rotateX(2deg)`;
        const opening = i === 0 && progress <= hold(0);
        captions[i].style.opacity = opening ? "1" : String(1 - smooth(Math.abs(distance) / (distance > 0 ? fadeIn : fadeOut)));
      }
      const hideActions = previous[visuals.length - 1] > .10;
      if (actions.inert !== hideActions) actions.inert = hideActions;
      if (root.dataset.chapter !== ids[current]) root.dataset.chapter = ids[current];
      const enter = windowProgress(scrollY, coreEntryScroll(top, viewportHeight), start);
      const release = desktop ? final.at : start + hold(ids.length - 1) * span;
      let along = windowProgress(scrollY, start, release);
      const out = windowProgress(scrollY, release, coreExitScroll(top + span + height, viewportHeight));
      if (desktop) {
        const next = milestones.findIndex(({ at }) => scrollY < at);
        if (next >= 0) {
          const before = milestones[next - 1];
          const from = before?.along ?? 0;
          const t = windowProgress(scrollY, before?.at ?? start, milestones[next].at);
          // Ease the initial approach into the steady chapter-to-chapter rate.
          const step = before ? t : t + firstEase * t * (1 - t);
          along = from + (milestones[next].along - from) * step;
        }
        for (const [index, { node }] of milestones.entries()) node.toggleAttribute("data-lit", next < 0 || index < next);
        const arrival = smooth(windowProgress(scrollY, release, release + span * .028));
        if (arrival !== lastArrival) {
          final.node.style.setProperty("--milestone-arrival", String(arrival));
          lastArrival = arrival;
        }
      }
      drawPiece(inlet, enter);
      drawPiece(rail, along);
      drawPiece(outlet, out);
      if (enter > 0 && enter < 1) placeHead(head, inlet, enter);
      else if (enter === 1 && along < 1) placeHead(head, rail, along);
      else if (along === 1 && out < 1) placeHead(head, outlet, out);
      else placeHead(head, null, null);
    }

    function locateFragment() {
      const index = ids.findIndex(id => location.hash === `#core-${id}`);
      if (motion.matches && index >= 0) window.scrollTo({ top: start + hold(index) * span, behavior: "instant" });
    }

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) { lastY = NaN; kick(); }
    });
    visibility.observe(root);
    const prepare = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      for (const image of visuals) {
        image.loading = "eager";
        void image.decode().catch(() => { /* The image's text alternative remains available. */ });
      }
      prepare.disconnect();
    }, { rootMargin: "160px 0px" });
    prepare.observe(root);
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    resize.observe(stage);
    resize.observe(document.body);
    const anchors = new MutationObserver(measure);
    anchors.observe(root, { attributes: true, attributeFilter: ["data-signal-in", "data-signal-out"] });
    measure();
    locateFragment();
    const unsubscribe = subscribe(frame => { if (inView) paint(frame); });
    motion.addEventListener("change", measure);
    window.addEventListener("hashchange", locateFragment);
    return () => {
      unsubscribe();
      resize.disconnect();
      anchors.disconnect();
      visibility.disconnect();
      prepare.disconnect();
      motion.removeEventListener("change", measure);
      window.removeEventListener("hashchange", locateFragment);
    };
  }, []);

  return <section className={styles.core} id="system" ref={rootRef} aria-labelledby="arc-heading">{children}</section>;
}
