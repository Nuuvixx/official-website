// One texture atlas and a small geometry kit for the software panes.
// A layer batches stationary surfaces by material. Only the sample findings get independent meshes.
import * as THREE from "three";
import { paintScreens } from "./core-screen-atlas";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const ROLES = ["body", "metal", "copper", "glass", "dark", "led"] as const;
export type Role = (typeof ROLES)[number];
export type Detail = "full" | "lite";
export type Parts = Partial<Record<Role, THREE.BufferGeometry>>;

export const SLAB = { w: 3.6, h: .10, d: 2.4 };
export const COLUMN_A = [-1.55, 1.02] as const;
export const COLUMN_B = [1.55, -1.02] as const;

const TILES = [
  "dashboard", "navigation", "checkout", "activity",
  "gateway", "payments", "messages", "webhooks",
  "identity", "permissions", "resources", "signIn",
  "records", "validation", "backup", "recovery",
  "pipeline", "runtime", "monitoring", "rollback",
  "application", "external",
] as const;
type Tile = (typeof TILES)[number];

export interface ComponentSpec {
  kind: Tile | "database" | "bridge" | "external";
  x: number;
  z: number;
  w: number;
  d: number;
  rot?: number;
  fault?: boolean;
  missing?: boolean;
  deferred?: boolean;
  misplaced?: [number, number, number, number];
}

const pane = (kind: ComponentSpec["kind"], x: number, z: number, w: number, d: number): ComponentSpec => ({ kind, x, z, w, d });
// The back row stops short of the central axis (the handover signal drops straight down it).
const front = .52, back = -.54;

/** A sample application, with the original findings and accepted risk preserved. */
export const LAYER_COMPONENTS: ComponentSpec[][] = [
  [
    pane("dashboard", -.66, back, 1.96, .85),
    pane("navigation", .90, back, 1.05, .85),
    { ...pane("checkout", .55, front, 1.26, .76), fault: true, misplaced: [.12, .21, .29, .16] },
    pane("activity", -1.28, .35, .64, .55),
  ],
  [
    pane("gateway", -.79, back, 1.61, .84),
    { ...pane("payments", .80, back, 1.26, .84), fault: true, misplaced: [.05, .10, -.14, -.16] },
    pane("messages", -.93, front, 1.26, .76),
    pane("webhooks", .24, front, .99, .76),
    { ...pane("external", 1.19, .46, .72, .61), fault: true, missing: true },
  ],
  [
    pane("identity", -.92, back, 1.30, .84),
    pane("permissions", .65, back, 1.59, .84),
    pane("signIn", -.89, front, 1.36, .76),
    pane("resources", .63, front, 1.56, .76),
  ],
  [
    pane("records", -.68, back, 1.83, .84),
    pane("validation", .88, back, 1.13, .84),
    pane("database", -1.13, .53, .82, .73),
    pane("backup", -.13, front, 1.02, .76),
    { ...pane("recovery", 1.02, front, 1.08, .76), fault: true, deferred: true },
  ],
  [
    pane("pipeline", -.64, back, 1.91, .84),
    pane("runtime", .92, back, 1.05, .84),
    pane("monitoring", -.79, front, 1.55, .76),
    pane("rollback", .85, front, 1.36, .76),
    { ...pane("bridge", 0, 0, .18, .18), fault: true, missing: true },
  ],
];

function face(w: number, d: number, h: number) {
  const x = w / 2, y = d / 2, bevel = Math.min(.038, h * .25);
  const r = .052;
  const shape = new THREE.Shape()
    .moveTo(-x + r, -y).lineTo(x - r, -y).lineTo(x, -y + r).lineTo(x, y - r)
    .lineTo(x - r, y).lineTo(-x + r, y).lineTo(-x, y - r).lineTo(-x, -y + r).closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: true, bevelSegments: 1, bevelSize: bevel, bevelThickness: bevel });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel, 0);
  return geometry;
}

class PartsBuilder {
  private readonly parts = new Map<Role, THREE.BufferGeometry[]>();

  add(role: Role, geometry: THREE.BufferGeometry, x = 0, y = 0, z = 0) {
    const source = geometry.index ? geometry.toNonIndexed() : geometry;
    if (source !== geometry) geometry.dispose();
    source.clearGroups();
    source.translate(x, y, z);
    const entries = this.parts.get(role) ?? [];
    entries.push(source);
    this.parts.set(role, entries);
  }

  beam(x1: number, z1: number, x2: number, z2: number, y: number, role: Role = "copper") {
    const strip = new THREE.BoxGeometry(Math.hypot(x2 - x1, z2 - z1), .006, .014);
    strip.rotateY(-Math.atan2(z2 - z1, x2 - x1));
    this.add(role, strip, (x1 + x2) / 2, y, (z1 + z2) / 2);
  }

  finish(): Parts {
    const result: Parts = {};
    for (const [role, geometries] of this.parts) {
      result[role] = geometries.length === 1 ? geometries[0] : mergeGeometries(geometries)!;
      if (geometries.length > 1) geometries.forEach(geometry => geometry.dispose());
    }
    return result;
  }
}

// Inspected panels fill a large part of the stage, so the full atlas uses 320px tiles.
const DISTRIBUTION = { columns: 4, rows: 6, tile: 320 };
function screen(w: number, d: number, tile: Tile) {
  const { columns, rows } = DISTRIBUTION;
  const index = TILES.indexOf(tile) + (tile === "external" ? 1 : 0);
  const c = index % columns, r = Math.floor(index / columns);
  const span = tile === "application" ? 2 : 1;
  const geometry = new THREE.PlaneGeometry(w, d);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (c + .015 + uv.getX(i) * (span - .03)) / columns, 1 - (r + .985 - uv.getY(i) * .97) / rows);
  }
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

function socket(parts: PartsBuilder, x: number, y: number, z: number, detail: Detail) {
  const ring = new THREE.RingGeometry(.055, .092, detail === "full" ? 16 : 10);
  ring.rotateX(-Math.PI / 2);
  parts.add("metal", ring, x, y, z);
}

export function buildComponent(spec: ComponentSpec, detail: Detail) {
  const moving = new PartsBuilder();
  const fixed = new PartsBuilder();
  const { w, d, kind } = spec;
  if (kind === "database") {
    moving.add("body", face(w - .03, d - .03, .034));
    for (let i = 0; i < 3; i++) {
      const radius = .232 - i * .009;
      const segments = detail === "full" ? 24 : 14;
      moving.add("body", new THREE.CylinderGeometry(radius, radius, .052, segments), 0, .072 + i * .065);
      moving.add("metal", new THREE.CylinderGeometry(radius, radius, .010, segments), 0, .101 + i * .065);
      moving.add("led", new THREE.BoxGeometry(.038, .011, .016), 0, .071 + i * .065, radius);
    }
    moving.add("copper", new THREE.BoxGeometry(w * .35, .009, .018), 0, .044, d * .35);
  } else if (kind === "bridge") {
    socket(moving, 0, .035, 0, detail);
    socket(fixed, 0, .006, 0, detail);
  } else {
    if (spec.fault) fixed.add("dark", face(w + .022, d + .022, .018));
    const height = spec.fault ? .048 : .034;
    moving.add("body", face(w, d, height));
    moving.add("glass", screen(w - .045, d - .045, kind), 0, height + .004);
    moving.beam(-w * .30, d / 2 + .008, w * .30, d / 2 + .008, height * .7, spec.fault ? "led" : "metal");
  }
  return { parts: moving.finish(), fixed: fixed.finish() };
}

export function buildPlate(detail: Detail) {
  const parts = new PartsBuilder();
  for (const [x, z] of [COLUMN_A, COLUMN_B, [0, 0]]) {
    socket(parts, x, SLAB.h / 2 + .012, z, detail);
  }
  // Thin conductive edge embedded in the fascia, away from the rounded corners.
  parts.beam(-1.60, 1.196, -.76, 1.196, 0);
  parts.beam(.76, 1.196, 1.60, 1.196, 0);
  return parts.finish();
}

export function buildTraces(layer: number) {
  const parts = new PartsBuilder();
  const y = SLAB.h / 2 + .002;
  const [ax, az] = COLUMN_A, [bx, bz] = COLUMN_B;
  if (layer === 0) {
    parts.beam(0, 0, ax, az, y);
    parts.beam(0, 0, bx, bz, y);
  } else {
    parts.beam(ax, az, ax, 0, y);
    parts.beam(ax, 0, bx, 0, y);
    parts.beam(bx, 0, bx, bz, y);
    for (const { x, z } of LAYER_COMPONENTS[layer]) {
      if (z !== 0) parts.beam(x, 0, x, z, y);
    }
  }
  return parts.finish().copper!;
}

/** The final software window, assembled from the same visual language as the Interface pane. */
export function buildApplication() {
  const group = new PartsBuilder();
  group.add("body", face(3.39, 1.95, .056));
  group.add("glass", screen(3.35, 1.91, "application"), 0, .06);
  return group.finish();
}

export function screenAtlas(detail: Detail) {
  const { columns, rows, tile: fullTile } = DISTRIBUTION;
  const tile = detail === "full" ? fullTile : 160;
  const canvas = document.createElement("canvas");
  canvas.width = columns * tile;
  canvas.height = rows * tile;
  paintScreens(canvas.getContext("2d")!, TILES, columns, tile);
  const atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = detail === "full" ? 4 : 2;
  return atlas;
}
