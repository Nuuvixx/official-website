import { windowProgress } from "@/components/motion/signal";
import { drawPiece, placeHead, shapePiece } from "@/components/motion/signal-parts";

export const ORBIT_RADII = [1, .86, .72, .58, .44] as const;
const FINAL_RADIUS = .68;
const TILT = .16;
const JOIN_ANGLE = -132 * Math.PI / 180;
const mergeStart = .875;
export const ORBIT_EXIT = .97;

type OrbitLayout = {
  width: number;
  height: number;
  floorY: number;
  radius: number;
  entryX: number;
  exitX: number;
  passageX: number;
};

type SignalElements = {
  inlet: SVGGElement;
  outlet: SVGGElement;
  head: SVGGElement;
  orbits: SVGGElement[];
  joins: SVGGElement[];
};

const xy = (x: number, y: number) => `${x.toFixed(2)} ${y.toFixed(2)}`;

/** Draw the desktop signal using the artwork's chapter progress. The stage supplies the page handoffs. */
export function configureDesktopOrbits(
  { width, height, floorY, radius, entryX, exitX, passageX }: OrbitLayout,
  { inlet, outlet, head, orbits, joins }: SignalElements,
  hold: (chapter: number) => number,
) {
  const cx = width / 2;
  const cos = Math.cos(JOIN_ANGLE);
  const sin = Math.sin(JOIN_ANGLE);
  const tangent = Math.hypot(sin, TILT * cos);
  const tx = -sin / tangent;
  const ty = TILT * cos / tangent;
  let lastMerge = -1;

  function shape(merge: number) {
    if (merge === lastMerge) return;
    lastMerge = merge;
    const overlap = windowProgress(merge, .65, 1);
    orbits[0].parentElement?.style.setProperty("--orbit-halo", String(.2 - .12 * overlap));
    const radii = ORBIT_RADII.map(scale => radius * (scale + (FINAL_RADIUS - scale) * merge));
    const points = radii.map(rx => ({ x: cx + rx * cos, y: floorY + rx * TILT * sin }));

    for (const [index, rx] of radii.entries()) {
      const ry = rx * TILT;
      const point = points[index];
      const start = xy(point.x, point.y);
      const opposite = xy(cx - rx * cos, floorY - ry * sin);
      const arc = `A${xy(rx, ry)} 0 1 1`;
      shapePiece(orbits[index], `M${start} ${arc} ${opposite} ${arc} ${start} Z`);

      if (index === 0) continue;
      const from = points[index - 1];
      const control = (radii[index - 1] - rx) * .44;
      shapePiece(joins[index - 1], `M${xy(from.x, from.y)} C${xy(from.x + tx * control, from.y + ty * control)} ${xy(point.x - tx * control, point.y - ty * control)} ${start}`);
    }

    const first = points[0];
    const shoulder = Math.min(height * .075, 60);
    const approach = first.y - Math.min(height * .10, 84);
    shapePiece(inlet, [
      `M${xy(entryX, 0)}`,
      `C${xy(entryX, shoulder * .38)} ${xy(passageX, shoulder * .16)} ${xy(passageX, shoulder)}`,
      `C${xy(passageX, shoulder + (approach - shoulder) * .42)} ${xy(passageX, approach - shoulder)} ${xy(passageX, approach)}`,
      `C${xy(passageX, approach + shoulder)} ${xy(first.x - tx * 18, first.y - ty * 18)} ${xy(first.x, first.y)}`,
    ].join(" "));

    const bottom = floorY + radius * FINAL_RADIUS * TILT;
    const drop = (height - bottom) * .5;
    shapePiece(outlet, `M${xy(cx, bottom)} C${xy(cx, bottom + drop)} ${xy(exitX, height - drop)} ${xy(exitX, height)}`);
  }

  return function paintOrbits(progress: number, enter: number, exit: number, still = false) {
    const amount = still ? 1 : windowProgress(progress, mergeStart, ORBIT_EXIT);
    const merge = amount * amount * (3 - 2 * amount);
    shape(merge);
    drawPiece(inlet, enter);
    drawPiece(outlet, exit);

    let active = inlet;
    let drawn = enter;
    for (const [index, orbit] of orbits.entries()) {
      const start = index === 0 ? 0 : hold(index - 1) + .037;
      const orbitStart = index === 0 ? start : start + .023;
      const loop = still ? 1 : windowProgress(progress, orbitStart, hold(index));
      if (index > 0) {
        const join = joins[index - 1];
        const bridge = windowProgress(progress, start, orbitStart);
        drawPiece(join, amount < 1 ? bridge : 0);
        if (bridge > 0) { active = join; drawn = bridge; }
      }
      // At coincidence the paths are geometrically identical. Paint their shared stroke once.
      drawPiece(orbit, amount < 1 || index === 0 ? loop : 0);
      if (loop > 0) { active = orbit; drawn = loop; }
    }

    orbits[0].toggleAttribute("data-converged", amount === 1);
    if (still || (amount > 0 && exit === 0) || exit === 1) {
      placeHead(head, null, null);
    } else if (amount === 1) {
      placeHead(head, outlet, exit);
    } else {
      placeHead(head, active, drawn > 0 ? drawn : null);
    }
  };
}
