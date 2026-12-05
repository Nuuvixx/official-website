import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import type { CoreState } from "./core-timeline";

export type Layout = "wide" | "narrow" | "centered";

export const CORE_FOV = 30;
export const FLOOR_Y = -3.15;
export const RELEASE_RING_RADIUS = 2;
export const SIGNAL_OUTPUT = [1.64, FLOOR_Y + .025, 1.12] as const;

export function projectSignalOutput(camera: PerspectiveCamera) {
  return new Vector3(...SIGNAL_OUTPUT).project(camera);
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
  const neededWidth = layout === "wide" ? MathUtils.lerp(5, 7.6, release) : layout === "narrow" ? 8.2 : 5.4;
  const distance = Math.max(state.distance + release * 1.2, neededWidth / (2 * Math.tan(halfFov) * camera.aspect));
  const elevation = state.elevation + pointerY * .05;

  camera.position.set(0, Math.sin(elevation) * distance, Math.cos(elevation) * distance);
  // As the stack closes, lead the eye down to the whole handover platform. The arc only changes
  // the camera framing, so the model and its circular floor retain their world-space proportions.
  camera.lookAt(0, -.42 - release * (layout === "narrow" ? .12 : 1.26), 0);
}
