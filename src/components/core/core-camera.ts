import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import type { CoreState } from "./core-timeline";

export type Layout = "wide" | "narrow" | "centered";

export const CORE_FOV = 30;
export const FLOOR_Y = -3.15;
export const RELEASE_RING_RADIUS = 2;
/** The signal leaves through the release ring (radius 2) at its front-right. */
export const SIGNAL_OUTPUT = [1.6, FLOOR_Y + .03, 1.2] as const;
/** Height above the assembled stack's top surface where the signal enters, on the rotation axis. */
export const SIGNAL_ENTRY_RISE = .5;

/** Projected position, as fractions of the canvas (0..1, y downward). */
export function projectFraction(camera: PerspectiveCamera, point: readonly [number, number, number]) {
  const v = new Vector3(...point).project(camera);
  return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
}

export function setCoreViewport(camera: PerspectiveCamera, width: number, height: number, layout: Layout) {
  camera.aspect = width / height;
  // Place the model alongside the copy on wide screens, and above it on narrow screens.
  if (layout === "wide") camera.setViewOffset(width, height, -width * .15, 0, width, height);
  else if (layout === "narrow") camera.setViewOffset(width, height, width * .07, height * .25, width, height);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}

export function frameCoreCamera(camera: PerspectiveCamera, state: CoreState, layout: Layout, pointerY: number) {
  const { release } = state;
  const halfFov = MathUtils.degToRad(CORE_FOV / 2);
  const neededWidth = layout === "wide" ? MathUtils.lerp(5, 7.6, release) : layout === "narrow" ? 7.15 : 5.8;
  const distance = Math.max(state.distance + release * 1.2, neededWidth / (2 * Math.tan(halfFov) * camera.aspect));
  const elevation = state.elevation + pointerY * .05;

  camera.position.set(0, Math.sin(elevation) * distance, Math.cos(elevation) * distance);
  // As the stack closes, lead the eye down to the whole handover platform. The arc only changes
  // the camera framing, so the model and its circular floor retain their world-space proportions.
  camera.lookAt(0, -.38 - release * (layout === "narrow" ? .10 : .65), 0);
}
