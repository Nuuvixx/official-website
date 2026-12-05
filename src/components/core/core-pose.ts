// Where each software panel sits: its slot in the stack (home) or the inspection pose in front of it.
// Pure maths shared by the engine and the structured tests.
import { Euler, Quaternion, Vector3 } from "three";
// Type-only import keeps this module loadable by the Node test scripts.
import type { CoreState } from "./core-timeline";

const LAYER_COUNT = 5;

export const SPACING_ASSEMBLED = .64;
export const SPACING_EXPLODED = .98;
// Slight misalignment of each layer in the fragmented opening state: [dx, dz, rotY, rotZ].
export const MISALIGN: [number, number, number, number][] = [[.42, .05, .13, .025], [-.55, .28, -.09, -.03], [.18, -.32, .05, .015], [-.3, .12, .11, -.02], [.46, .22, -.07, .02]];

/**
 * The inspection pose, in world space (independent of the stack's yaw): in front of the stack and
 * tilted back so the panel's surface faces the camera. Far enough forward (z) that the tilted panel
 * clears the stack (half depth 1.2) on its way up.
 */
export const INSPECT_POSE = { y: 1.5, z: 1.95, tilt: 1.02, drop: 1.0, back: .55 } as const;

/** The stack steps down and back for the walkthrough, leaving the inspection space above and in front. */
export function rootOffset(state: CoreState, out: Vector3) {
  return out.set(0, -INSPECT_POSE.drop * state.inspecting, -INSPECT_POSE.back * state.inspecting);
}

export function stackSpacing(state: CoreState) {
  return SPACING_ASSEMBLED + (SPACING_EXPLODED - SPACING_ASSEMBLED) * state.explode;
}

export function layerY(index: number, spacing: number) {
  return (LAYER_COUNT - 1) / 2 * spacing - index * spacing;
}

const smooth = (v: number) => { const t = v < 0 ? 0 : v > 1 ? 1 : v; return t * t * (3 - 2 * t); };
const euler = new Euler();
const yawInverse = new Quaternion();
const tilt = new Quaternion();
const target = new Vector3();
const offset = new Vector3();
const up = new Vector3(0, 1, 0);

export interface Pose { position: Vector3; quaternion: Quaternion }

/** The panel's slot in the stack, in the stack's (root) space. */
export function homePose(i: number, state: CoreState, out: Pose) {
  const [dx, dz, ry, rz] = MISALIGN[i];
  const m = state.misalign;
  out.position.set(dx * m, layerY(i, stackSpacing(state)), dz * m);
  out.quaternion.setFromEuler(euler.set(0, ry * m, rz * m));
  return out;
}

/**
 * The panel's actual pose in root space, given the root's yaw. It slides straight out of its slot
 * first (clear of its neighbours), then rises and turns toward the viewer, and retraces the same path
 * on the way back. `home` must already hold the home pose.
 */
export function panelPose(i: number, state: CoreState, rootYaw: number, home: Pose, out: Pose) {
  rootOffset(state, offset);
  const w = state.focus[i];
  out.position.copy(home.position);
  out.quaternion.copy(home.quaternion);
  if (w <= 0) return out;
  // Target in root space: the world pose with the root's yaw removed.
  target.set(0, INSPECT_POSE.y, INSPECT_POSE.z).sub(offset).applyAxisAngle(up, -rootYaw);
  yawInverse.setFromAxisAngle(up, -rootYaw);
  tilt.setFromEuler(euler.set(INSPECT_POSE.tilt, 0, 0)).premultiply(yawInverse);
  const slide = smooth(w / .42);
  const rise = smooth((w - .3) / .7);
  out.position.set(
    home.position.x + (target.x - home.position.x) * rise,
    home.position.y + (target.y - home.position.y) * rise,
    home.position.z + (target.z - home.position.z) * slide,
  );
  out.quaternion.slerp(tilt, rise);
  return out;
}
