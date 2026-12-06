import { windowProgress } from "@/components/motion/signal";
import { drawPiece, shapePiece } from "@/components/motion/signal-parts";

export const orbitScales = [1, .85, .7, .55, .4] as const;
export const orbitEntry = .026;
export const settledOrbitScale = .67;
const transferSpan = .014;

type OrbitGeometry = { x: number; y: number; rx: number; ry: number };
type OrbitLead = { piece: SVGGElement; progress: number };

function ellipse({ x, y, rx, ry }: OrbitGeometry, scale: number) {
  const a = rx * scale;
  const b = ry * scale;
  const quarter = `A ${a} ${b} 0 0 1`;
  return `M ${x} ${y - b} ${quarter} ${x + a} ${y} ${quarter} ${x} ${y + b} ${quarter} ${x - a} ${y} ${quarter} ${x} ${y - b} Z`;
}

/** The desktop orbits share the artwork's scroll timeline and the signal's single leading point. */
export function createArcOrbits(
  route: SVGSVGElement, chapterHold: (index: number) => number, rest: number,
) {
  const rings = [...route.querySelectorAll<SVGGElement>("[data-arc-orbits] [data-piece^='arc-orbit-']")];
  const bridge = route.querySelector<SVGGElement>("[data-piece='arc-transfer']")!;
  // Complete each sweep before the chapter's hold centre, including whole-pixel scroll rounding.
  const completedAt = orbitScales.map((_, index) => chapterHold(index) - .001);
  const last = orbitScales.length - 1;
  const mergeStart = chapterHold(orbitScales.length) - rest;
  const mergeEnd = chapterHold(orbitScales.length) + rest;
  let geometry: OrbitGeometry;
  let shapeApproach: (apexY: number) => void;
  let lastMerge = NaN;

  function transfer(from: number, to: number, progress: number): OrbitLead {
    const { x, y, ry } = geometry;
    const entryY = y - ry * orbitScales[from];
    const exitY = y - ry * orbitScales[to];
    const reach = Math.max(5, Math.abs(exitY - entryY) * .5);
    // The bridge only guides the pulse. The drawn signal stays on the ring paths.
    shapePiece(bridge, `M ${x} ${entryY} C ${x + reach} ${entryY} ${x - reach} ${exitY} ${x} ${exitY}`);
    return { piece: bridge, progress };
  }

  return {
    mergeEnd,
    measure(next: OrbitGeometry, updateApproach: (apexY: number) => void) {
      geometry = next;
      shapeApproach = updateApproach;
      shapeApproach(next.y - next.ry);
      lastMerge = NaN;
    },
    paint(progress: number): OrbitLead | undefined {
      const merge = windowProgress(progress, mergeStart, mergeEnd);
      const eased = merge * merge * (3 - 2 * merge);
      if (merge !== lastMerge) {
        const outerScale = 1 + (settledOrbitScale - 1) * eased;
        shapeApproach(geometry.y - geometry.ry * outerScale);
      }
      let lead: OrbitLead | undefined;

      rings.forEach((piece, index) => {
        if (merge !== lastMerge) {
          const scale = orbitScales[index];
          shapePiece(piece, ellipse(geometry, scale + (settledOrbitScale - scale) * eased));
          if (index > 0) piece.style.opacity = String(1 - windowProgress(merge, .85, 1));
        }

        const from = index === 0 ? orbitEntry : completedAt[index - 1] + transferSpan;
        const to = completedAt[index];
        const drawn = windowProgress(progress, from, to);
        drawPiece(piece, merge === 1 && index > 0 ? 0 : drawn);
        if (index > 0 && progress >= completedAt[index - 1] && progress < from) {
          lead = transfer(index - 1, index, windowProgress(progress, completedAt[index - 1], from));
        } else if (progress >= from && progress < to) {
          lead = { piece, progress: drawn };
        }
      });
      lastMerge = merge;

      const lapStart = completedAt[last] + transferSpan;
      if (progress >= completedAt[last] && progress < lapStart) {
        return transfer(last, 0, windowProgress(progress, completedAt[last], lapStart));
      }
      if (progress >= lapStart && progress < mergeStart) {
        return { piece: rings[0], progress: windowProgress(progress, lapStart, mergeStart) };
      }
      if (progress >= mergeStart && merge < 1) {
        // The outer sweep reaches the final ring's right tangent as the outlet takes over.
        return { piece: rings[0], progress: merge / 4 };
      }
      return lead;
    },
  };
}
