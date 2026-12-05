"use client";

import { useEffect, useRef } from "react";
import { subscribe } from "./conductor";
import { coreEntryScroll, coreExitScroll, HEAD_LINE, windowProgress } from "./signal";
import { drawPiece, placeHead, shapePiece, SignalDefs, SignalHead, SignalPiece } from "./signal-parts";
import styles from "./thread.module.css";

/**
 * The homepage signal: page overlay and conductor of the whole journey (see ./signal.ts).
 *
 * Pieces drawn here: the hero route (from the tower's mast, registered to the artwork and following its
 * parallax; in a layer inside the hero) and, in page coordinates, the run from the System Core through
 * Studio, Labs and the workbench to the landscape. The Core's stage and model draw their own stretch from the same
 * timeline (SystemCore). The landscape's stretch (sky approach, ring) is driven from here,
 * because its arrival is what lights the ring.
 *
 * Measurement happens only on layout changes; each frame does arithmetic and writes changed values.
 */

/** Tower mast in each hero artwork variant (artwork pixels, measured from the images). */
const TOWER = {
  wide: { width: 1536, height: 1024, tip: [874, 489], base: [873, 598] },
  narrow: { width: 640, height: 784, tip: [133, 374], base: [133, 456] },
} as const;
/** Painted ring in the landscape artwork (1536 × 1024): the apex where the signal lands. */
const RING_APEX = [894, 487] as const;
const LANDSCAPE = { width: 1536, height: 1024 };
const MAIN = ["drop", "rule", "spine", "labs-rule", "gutter"] as const;
type Main = (typeof MAIN)[number];

interface Span { start: number; end: number }
type Point = { x: number; y: number };

export default function Thread() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const home = svg?.parentElement;
    if (!svg || !home) return;
    const q = <T extends Element>(selector: string, root: ParentNode = home) => root.querySelector<T>(selector);
    const scene = q<HTMLElement>("[data-hero-scene]");
    const hero = scene?.parentElement;
    const core = q<HTMLElement>("#system");
    const closing = q<HTMLElement>("[aria-labelledby='closing-heading']");
    const column = q<HTMLElement>("[data-signal-frame]");
    const studioRule = q<HTMLElement>("[data-signal-anchor='studio-rule']");
    const labsRule = q<HTMLElement>("[data-signal-anchor='labs-rule']");
    const plate = closing && q<HTMLElement>("[data-closing-scene] > div", closing);
    const sky = closing && q<SVGSVGElement>("[data-signal-sky]", closing);
    const gate = closing && q<SVGSVGElement>("[data-closing-gate]", closing);
    if (!scene || !hero || !core || !closing || !column || !studioRule || !labsRule || !plate || !sky || !gate) return;
    const statement = q<HTMLElement>("[data-signal-statement]");
    const cue = q<HTMLElement>("[data-signal-avoid]");
    const heroLayer = q<SVGSVGElement>("[data-signal-hero]", hero);
    if (!heroLayer) return;
    const heroPiece = q<SVGGElement>("[data-piece='hero']", heroLayer)!;
    const heroHead = q<SVGGElement>("[data-signal-head]", heroLayer)!;
    const beacon = [...heroLayer.querySelectorAll<SVGCircleElement>("[data-beacon]")];
    const gap = q<HTMLElement>("[data-signal-gap]", hero);
    const head = q<SVGGElement>("[data-signal-head]", svg)!;
    const main = Object.fromEntries(MAIN.map(name => [name, q<SVGGElement>(`[data-piece='${name}']`, svg)!])) as Record<Main, SVGGElement>;
    const skyPiece = q<SVGGElement>("[data-piece='sky']", sky)!;
    const skyHead = q<SVGGElement>("[data-signal-head]", sky)!;
    const rims = [...gate.querySelectorAll<SVGGElement>("[data-piece^='rim']")];
    const rimHeads = [...gate.querySelectorAll<SVGGElement>("[data-signal-head]")];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const narrow = matchMedia("(max-width: 730px)");

    // Layout cache: positions relative to `home`, scroll windows in document scroll offsets.
    let ready = false;
    let homeTop = 0;
    let heroLeft = 0, heroTop = 0, heroHeight = 1, heroBottom = 0;
    /** Phones: the route out from behind the calls to action (see measure). */
    let detour: { y: number; side: number; low: number } | null = null;
    let sceneBox = { x: 0, y: 0, w: 1, h: 1 };
    let tip: Point = { x: 0, y: 0 }, base: Point = { x: 0, y: 0 };
    let entryX = 0;
    let heroWindow: Span = { start: 0, end: 1 };
    const windows = {} as Record<Main, Span>;
    let nodes: { element: HTMLElement; at: number; lit: boolean }[] = [];
    let closingTop = 0, closingHeight = 1, stageHeight = 1, gutterX = 0;
    let apex: Point = { x: 0, y: 0 };
    let sky0 = 0, arrive = 1, rimEnd = 1, settle = 1;
    let glow: Span = { start: 0, end: 1 };
    let viewport = 0;
    let lastHero = "";
    let lastSky = "";
    let lastScroll = NaN;

    const closingScroll = (p: number) => closingTop - viewport + p * closingHeight;
    const setData = (element: Element, key: string, value: string) => {
      const target = element as HTMLElement;
      if (target.dataset[key] !== value) target.dataset[key] = value;
    };

    function measure() {
      const scrollY = window.scrollY;
      viewport = window.innerHeight;
      const box = home!.getBoundingClientRect();
      homeTop = box.top + scrollY;
      const width = home!.clientWidth;
      const rel = (rect: DOMRect) => ({ top: rect.top - box.top, bottom: rect.bottom - box.top, left: rect.left - box.left, right: rect.right - box.left });
      svg!.setAttribute("viewBox", `0 0 ${width} ${Math.round(box.height)}`);
      svg!.style.height = `${box.height}px`;

      // Gutters just outside the content column; ticks bridge the gap back to the content.
      const content = rel(column!.getBoundingClientRect());
      const leftX = Math.max(7, content.left - 14);
      gutterX = Math.min(width - 7, content.right + 14);
      home!.style.setProperty("--signal-reach", `${(content.left - leftX).toFixed(1)}px`);

      // Hero: the scene's layout box (untransformed) and the tower in it, by object-fit: cover maths.
      const heroRect = rel(hero!.getBoundingClientRect());
      heroLeft = heroRect.left; heroTop = heroRect.top; heroBottom = heroRect.bottom; heroHeight = heroRect.bottom - heroRect.top;
      sceneBox = { x: heroRect.left + scene!.offsetLeft, y: heroRect.top + scene!.offsetTop, w: scene!.offsetWidth, h: scene!.offsetHeight };
      const art = narrow.matches ? TOWER.narrow : TOWER.wide;
      const style = getComputedStyle(scene!);
      const fx = parseFloat(style.getPropertyValue("--hero-x")) || .5;
      const fy = parseFloat(style.getPropertyValue("--hero-y")) || .5;
      const artWidth = Math.max(sceneBox.w, sceneBox.h * art.width / art.height);
      const scale = artWidth / art.width;
      const artLeft = (sceneBox.w - artWidth) * fx, artTop = (sceneBox.h - art.height * scale) * fy;
      tip = { x: sceneBox.x + artLeft + art.tip[0] * scale, y: sceneBox.y + artTop + art.tip[1] * scale };
      base = { x: sceneBox.x + artLeft + art.base[0] * scale, y: sceneBox.y + artTop + art.base[1] * scale };
      // Where the line enters the Core's stage: above the model's Interface port (projected by the
      // scene), moved aside if the hero's scroll cue sits there.
      const portIn = Number((core!.dataset.signalPortIn ?? (narrow.matches ? ".43" : ".65")).split(",")[0]);
      entryX = portIn * width;
      const cueBox = cue ? rel(cue.getBoundingClientRect()) : null;
      if (cueBox) {
        const left = cueBox.left - 16, right = cueBox.right + 16;
        if (entryX > left && entryX < right) entryX = Math.abs(tip.x - left) <= Math.abs(tip.x - right) ? left : right;
      }

      // Phones: the tower stands behind the stacked calls to action. The line leaves the mast through the
      // gap under the buttons, passes beside the inquiry link and round the scroll cue's far side.
      detour = null;
      const actions = gap?.nextElementSibling as HTMLElement | null | undefined;
      const inquiry = actions?.nextElementSibling as HTMLElement | null | undefined;
      if (narrow.matches && actions && inquiry && cueBox) {
        const buttons = rel(actions.getBoundingClientRect());
        const range = document.createRange();
        range.selectNodeContents(inquiry);
        const link = rel(range.getBoundingClientRect());
        if (link.right > link.left && tip.x > buttons.left && tip.x < buttons.right && tip.y < buttons.bottom && base.y > buttons.bottom) {
          const side = Math.max(link.right, tip.x) + 16;
          entryX = Math.max(entryX, cueBox.right + 16);
          detour = { y: (buttons.bottom + link.top) / 2, side, low: cueBox.top - 44 };
        }
      }
      const coreRect = rel(core!.getBoundingClientRect());
      const coreTopDoc = homeTop + coreRect.top, coreBottomDoc = homeTop + coreRect.bottom;
      heroWindow = { start: 0, end: coreEntryScroll(coreTopDoc, viewport) };

      // Where it leaves: straight below the release ring, unless the Studio statement is in the way
      // (narrow screens), in which case it runs down the right-hand gutter.
      let exitX = Number((core!.dataset.signalPortOut ?? ".8").split(",")[0]) * width;
      let statementRight = 0;
      if (statement) {
        const range = document.createRange();
        range.selectNodeContents(statement);
        statementRight = rel(range.getBoundingClientRect()).right;
      }
      if (narrow.matches || exitX < statementRight + 32 || exitX > gutterX) exitX = gutterX;
      setData(core!, "signalIn", (entryX / width).toFixed(4));
      setData(core!, "signalOut", (exitX / width).toFixed(4));

      // The authored run: down beside the statement, along the Studio index's rule, down the spine past
      // each service, along the Labs rule past each project, down the right gutter past the workbench.
      const r = 22;
      const ruleY = Math.round(rel(studioRule!.getBoundingClientRect()).top) + .5;
      const labsY = Math.round(rel(labsRule!.getBoundingClientRect()).top) + .5;
      const closingRect = rel(closing!.getBoundingClientRect());
      const turn = exitX - leftX > 2 * r;
      const paths: Record<Main, string> = {
        drop: turn ? `M${exitX} ${coreRect.bottom} V${ruleY - r} Q${exitX} ${ruleY} ${exitX - r} ${ruleY}` : `M${exitX} ${coreRect.bottom} V${ruleY}`,
        rule: turn ? `M${exitX - r} ${ruleY} H${leftX + r} Q${leftX} ${ruleY} ${leftX} ${ruleY + r}` : `M${exitX} ${ruleY} V${ruleY + r}`,
        spine: `M${leftX} ${ruleY + r} V${labsY - r} Q${leftX} ${labsY} ${leftX + r} ${labsY}`,
        "labs-rule": `M${leftX + r} ${labsY} H${gutterX - r} Q${gutterX} ${labsY} ${gutterX} ${labsY + r}`,
        gutter: `M${gutterX} ${labsY + r} V${closingRect.top}`,
      };
      const reach = (y: number) => homeTop + y - HEAD_LINE * viewport;
      // Horizontal runs carry the light across while the page moves on a little; they never stall it.
      const run = (length: number) => Math.min(viewport * .3, Math.max(90, length * .3));
      let previous = coreExitScroll(coreBottomDoc, viewport);
      for (const name of MAIN) {
        shapePiece(main[name], paths[name]);
        const length = (main[name].children[1] as SVGPathElement).getTotalLength();
        const start = previous;
        const end = name === "rule" || name === "labs-rule" ? start + run(length)
          : Math.max(start + length * .4, reach(name === "drop" ? ruleY : name === "spine" ? labsY : closingRect.top));
        windows[name] = { start, end };
        previous = end;
      }

      // Landmarks light as the signal passes them: services on the spine, projects on the Labs rule
      // (or the gutter where they stack), the workbench on the gutter.
      const along = (name: Main, from: number, to: number, at: number) => {
        const span = windows[name];
        return span.start + windowProgress(at, from, to) * (span.end - span.start);
      };
      nodes = [...home!.querySelectorAll<HTMLElement>("[data-thread-node]")].map(element => {
        const rect = rel(element.getBoundingClientRect());
        const centreY = (rect.top + rect.bottom) / 2;
        let at: number;
        if (studioRule!.contains(element)) at = along("spine", ruleY, labsY, centreY);
        else if (labsRule!.contains(element) && Math.abs(rect.top - labsY) < 3) at = along("labs-rule", leftX, gutterX, (rect.left + rect.right) / 2);
        else at = along("gutter", labsY, closingRect.top, Math.min(rect.top + 24, centreY));
        return { element, at, lit: element.hasAttribute("data-lit") };
      });

      // Landscape: in from the gutter through the sky, landing on the ring's apex.
      closingTop = homeTop + closingRect.top;
      closingHeight = closingRect.bottom - closingRect.top;
      stageHeight = plate!.offsetHeight;
      const stageWidth = plate!.offsetWidth;
      const plateStyle = getComputedStyle(plate!);
      const ox = parseFloat(plateStyle.getPropertyValue("--ox")) || .5;
      const oy = parseFloat(plateStyle.getPropertyValue("--oy")) || .5;
      const artScale = Math.max(stageWidth / LANDSCAPE.width, stageHeight / LANDSCAPE.height);
      apex = {
        x: (stageWidth - LANDSCAPE.width * artScale) * ox + RING_APEX[0] * artScale,
        y: (stageHeight - LANDSCAPE.height * artScale) * oy + RING_APEX[1] * artScale,
      };
      // The camera settles toward the ring itself, so the landing point does not slide while it moves.
      plate!.style.transformOrigin = `${apex.x.toFixed(1)}px ${apex.y.toFixed(1)}px`;
      sky0 = windows.gutter.end;
      arrive = Math.max(sky0 + viewport * .2, closingScroll(.64));
      rimEnd = Math.max(arrive + viewport * .08, closingScroll(.76));
      glow = { start: Math.max(arrive, closingScroll(.7)), end: Math.max(rimEnd, closingScroll(.86)) };
      settle = Math.max(glow.end, closingScroll(.9));
      lastHero = lastSky = "";
      lastScroll = NaN;
      ready = true;
      setData(svg!, "ready", "true");
      paint(scrollY);
    }

    function paintHero(scroll: number) {
      // Mirror the hero scene's CSS transform (page.module.css, pointer from cinematic-motion) so the
      // route stays on the mast while the artwork sinks, scales and follows the pointer.
      let tx = 0, ty = 0, s = 1;
      if (!reduced.matches) {
        const p = Math.min(1, Math.max(0, (scroll - homeTop - heroTop) / heroHeight));
        const px = parseFloat(scene!.style.getPropertyValue("--pointer-x")) || 0;
        const py = parseFloat(scene!.style.getPropertyValue("--pointer-y")) || 0;
        tx = px * -10;
        ty = narrow.matches ? 0 : p * .14 * sceneBox.h + py * -6;
        s = 1.04 + p * .06;
      }
      const cx = sceneBox.x + sceneBox.w / 2, cy = sceneBox.y + sceneBox.h / 2;
      const move = (point: Point) => ({ x: cx + (point.x - cx) * s + tx, y: cy + (point.y - cy) * s + ty });
      const a = move(tip), b = move(base);
      // Hero-local coordinates (the layer lives inside the hero, beneath its copy).
      const at = (x: number, y: number) => `${(x - heroLeft).toFixed(1)} ${(y - heroTop).toFixed(1)}`;
      let d: string;
      if (detour && detour.y > a.y + 8) {
        // Down the mast behind the button, out through the gap beneath it, down beside the inquiry link,
        // then across above the scroll cue to where the Core stage takes the line.
        const r = 6, { y, side, low } = detour;
        d = `M${at(a.x, a.y)} L${at(a.x, y - r)} Q${at(a.x, y)} ${at(a.x + r, y)} L${at(side - r, y)} Q${at(side, y)} ${at(side, y + r)} L${at(side, low - 30)} C${at(side, low)} ${at(entryX, low - 10)} ${at(entryX, low + 24)} L${at(entryX, heroBottom)}`;
      } else {
        // Down the mast, then a single bend to where the System Core stage takes the line.
        const bend = Math.max(12, (heroBottom - b.y) * .5);
        d = `M${at(a.x, a.y)} L${at(b.x, b.y)} C${at(b.x, b.y + bend)} ${at(entryX, heroBottom - bend)} ${at(entryX, heroBottom)}`;
      }
      if (d === lastHero) return;
      lastHero = d;
      shapePiece(heroPiece, d);
      for (const circle of beacon) { circle.setAttribute("cx", (a.x - heroLeft).toFixed(2)); circle.setAttribute("cy", (a.y - heroTop).toFixed(2)); }
    }

    const vars = new WeakMap<Element, Map<string, string>>();
    function setVar(element: Element, name: string, value: number) {
      const text = value.toFixed(4);
      let cache = vars.get(element);
      if (!cache) vars.set(element, cache = new Map());
      if (cache.get(name) === text) return;
      cache.set(name, text);
      (element as SVGElement).style.setProperty(name, text);
    }

    function paintClosing(scroll: number) {
      const still = reduced.matches;
      const p = Math.min(1, Math.max(0, (scroll + viewport - closingTop) / closingHeight));
      // Plate camera (page.module.css): translateY((1 - k) * 2%) about the apex, k = min(p / .9, 1).
      const k = still ? 1 : Math.min(1, p / .9);
      const landing = { x: apex.x, y: apex.y + (1 - k) * .02 * stageHeight };
      const d = `M${gutterX.toFixed(1)} -4 C${gutterX.toFixed(1)} ${(landing.y * .5).toFixed(1)} ${(landing.x + (gutterX - landing.x) * .1).toFixed(1)} ${(landing.y * .62).toFixed(1)} ${landing.x.toFixed(1)} ${landing.y.toFixed(1)}`;
      if (d !== lastSky) { lastSky = d; shapePiece(skyPiece, d); }
      const approach = still ? 1 : windowProgress(scroll, sky0, arrive);
      // The ring responds to the signal's arrival, not to a scroll threshold of its own.
      const rim = still ? 1 : windowProgress(scroll, arrive, rimEnd);
      drawPiece(skyPiece, approach);
      for (const piece of rims) drawPiece(piece, rim);
      setVar(gate!, "--glow", still ? 1 : windowProgress(scroll, glow.start, glow.end));
      setVar(gate!, "--rim", rim);
      placeHead(skyHead, skyPiece, approach > 0 && approach < 1 ? approach : null);
      rimHeads.forEach((rimHead, i) => placeHead(rimHead, rims[i], rim > 0 && rim < 1 ? rim : null));
      const state = still || scroll >= settle ? "settled" : scroll >= rimEnd ? "lit" : scroll >= arrive ? "igniting" : scroll >= sky0 ? "arriving" : "emerging";
      if (closing!.dataset.state !== state) closing!.dataset.state = state;
    }

    function paint(scroll: number) {
      if (!ready) return;
      paintHero(scroll);
      if (scroll === lastScroll) return;
      lastScroll = scroll;
      const still = reduced.matches;
      const heroProgress = still ? 1 : windowProgress(scroll, heroWindow.start, heroWindow.end);
      drawPiece(heroPiece, heroProgress);
      for (const circle of beacon) circle.toggleAttribute("data-on", heroProgress > 0);
      placeHead(heroHead, heroPiece, heroProgress > 0 && heroProgress < 1 ? heroProgress : null);
      let active: [SVGGElement, number] | null = null;
      let segment = heroProgress < 1 ? "hero" : "core";
      for (const name of MAIN) {
        const progress = still ? 1 : windowProgress(scroll, windows[name].start, windows[name].end);
        drawPiece(main[name], progress);
        if (progress > 0) segment = name;
        if (progress > 0 && progress < 1) active = [main[name], progress];
      }
      placeHead(head, active?.[0], active ? active[1] : null);
      for (const node of nodes) {
        const lit = still || scroll >= node.at;
        if (lit !== node.lit) { node.lit = lit; node.element.toggleAttribute("data-lit", lit); }
      }
      paintClosing(scroll);
      if (scroll >= sky0) segment = scroll >= settle ? "settled" : scroll >= arrive ? "ring" : "landscape";
      setData(svg!, "segment", still ? "settled" : segment);
      setData(svg!, "progress", (still ? 1 : Math.min(1, Math.max(0, scroll / settle))).toFixed(3));
    }

    let pending = 0;
    const schedule = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(measure);
    };
    const unsubscribe = subscribe(frame => { paint(frame.scrollY); return false; });
    const resize = new ResizeObserver(schedule);
    resize.observe(home);
    const ports = new MutationObserver(schedule);
    ports.observe(core, { attributes: true, attributeFilter: ["data-signal-port-in", "data-signal-port-out"] });
    narrow.addEventListener("change", schedule);
    reduced.addEventListener("change", schedule);
    void document.fonts?.ready.then(schedule);
    schedule();

    return () => {
      cancelAnimationFrame(pending);
      unsubscribe();
      resize.disconnect();
      ports.disconnect();
      narrow.removeEventListener("change", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <svg ref={svgRef} className={styles.overlay} aria-hidden="true" focusable="false" data-signal>
      <SignalDefs />
      {MAIN.map(name => <SignalPiece key={name} name={name} />)}
      <SignalHead />
    </svg>
  );
}
