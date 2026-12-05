// System Core component catalogue: the five layers as recognisable, procedurally modelled assemblies.
// Loaded with the engine (never in the initial bundle). Everything is built once, in component-local
// space (y = 0 on the plate's top surface, front facing +z), split by material role, then merged.
//
// Design language, shared by every layer so the stack reads as one engineered system:
// - graphite anodised housings with micro-bevelled edges (body),
// - brushed titanium for bezels, bands, footings, fasteners and hardware (metal),
// - copper only where something conducts: contacts, pins, traces (copper),
// - smoked glass displays showing simplified, text-free interfaces (glass),
// - recessed dark ports, vents and slots (dark),
// - one small status light per assembly, which tells the story's state (led).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Role = "body" | "metal" | "copper" | "glass" | "dark" | "led";
export const ROLES: Role[] = ["body", "metal", "copper", "glass", "dark", "led"];
export type Detail = "full" | "lite";
export type Parts = Partial<Record<Role, THREE.BufferGeometry>>;

export const SLAB = { w: 3.6, h: .2, d: 2.4 };
/** Conduit columns (layer-local x, z) that the signal and the inter-layer conduits run through. */
export const COLUMN_A = [-1.55, 1.02] as const;
export const COLUMN_B = [1.55, -1.02] as const;

export interface ComponentSpec {
  kind: Kind;
  x: number;
  z: number;
  rot?: number;
  fault?: boolean;
  /** Absent in the opening state; the repair brings it in and seats it. */
  missing?: boolean;
  /** A finding logged as a known risk instead of fixed in this scope; it stays flagged through handover. */
  deferred?: boolean;
  /** Displacement in the opening state, undone by the repair: [dx, dy, dz, rotY]. */
  misplaced?: [number, number, number, number];
}

type Kind =
  | "browser" | "dashboard" | "checkout" | "mobile" | "controls"
  | "gateway" | "payments" | "queue" | "webhook" | "exchange" | "connector"
  | "boundary" | "auth" | "vault" | "gate" | "permissions"
  | "database" | "replica" | "recovery" | "backup"
  | "pipeline" | "build" | "test" | "release" | "servers" | "monitor" | "deployRail" | "bridge";

/** The illustrative system. Findings per layer match FINDINGS in core-timeline (1, 2, 0, 1, 1). */
export const LAYER_COMPONENTS: ComponentSpec[][] = [
  [ // Interface: what customers see and use.
    { kind: "browser", x: -1.2, z: -.18 },
    { kind: "dashboard", x: -.4, z: -.18 },
    // The checkout flow that "stops halfway": knocked out of place, put back by the repair.
    { kind: "checkout", x: .4, z: -.18, fault: true, misplaced: [.15, .32, 1.45, .55] },
    // Input and navigation controls, kept clear of the diagonal trace the signal follows to column A.
    { kind: "controls", x: 1.2, z: -.18 },
    { kind: "controls", x: -.6, z: .76 }, { kind: "controls", x: .2, z: .76 },
    // The phone sits at the front: the closest framing crops the plate's back-right corner.
    { kind: "mobile", x: 1.0, z: .72 },
  ],
  [ // Integrations: the application's connections to business services.
    { kind: "gateway", x: -1.1, z: -.5 },
    // The failing service: a payment processor unseated from its socket.
    { kind: "payments", x: 0, z: -.5, fault: true, misplaced: [0, .07, 0, .2] },
    { kind: "queue", x: 1.1, z: -.5 },
    { kind: "webhook", x: -1.1, z: .5 },
    { kind: "exchange", x: 0, z: .5 },
    // The integration that was never connected: an empty socket until the repair plugs it in.
    { kind: "connector", x: 1.1, z: .5, fault: true, missing: true },
  ],
  [ // Access: the trust boundary. Reviewed without findings.
    { kind: "boundary", x: 0, z: 0 },
    { kind: "auth", x: -.62, z: -.12 },
    { kind: "vault", x: .62, z: -.16 },
    { kind: "gate", x: 0, z: .8 },
    { kind: "permissions", x: 0, z: -.58 },
  ],
  [ // Data: storage, replication, backup and recovery.
    { kind: "replica", x: -1.15, z: -.05 },
    { kind: "database", x: -.38, z: -.05 },
    { kind: "recovery", x: .38, z: -.05, fault: true, deferred: true },
    { kind: "backup", x: 1.15, z: -.05 },
  ],
  [ // Delivery: the pipeline, the servers and the path to production.
    { kind: "pipeline", x: 0, z: -.62 },
    { kind: "build", x: -.9, z: -.62 }, { kind: "test", x: 0, z: -.62 }, { kind: "release", x: .9, z: -.62 },
    { kind: "servers", x: -1.0, z: .46 },
    { kind: "monitor", x: 1.0, z: .46 },
    { kind: "deployRail", x: 0, z: 0 },
    // The missing bridge to production: the coupling the handover signal finally runs through.
    { kind: "bridge", x: 0, z: 0, fault: true, missing: true },
  ],
];

// ---------------------------------------------------------------------------------------------
// Geometry kit

class Kit {
  private parts = new Map<Role, THREE.BufferGeometry[]>();
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  constructor(readonly detail: Detail) {}
  get full() { return this.detail === "full"; }

  /** Run `build` with an extra transform applied to everything it adds. */
  at(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, build: () => void) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    build();
    this.stack.pop();
  }

  add(role: Role, geometry: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (g !== geometry) geometry.dispose();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    const local = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(this.stack[this.stack.length - 1].clone().multiply(local));
    let list = this.parts.get(role);
    if (!list) this.parts.set(role, list = []);
    list.push(g);
  }

  merged(): Parts {
    const out: Parts = {};
    for (const [role, list] of this.parts) {
      out[role] = mergeGeometries(list, false)!;
      for (const g of list) g.dispose();
    }
    this.parts.clear();
    return out;
  }

  // ---- primitives ----
  /** Rounded-rectangle footprint (w × d) extruded upward to height h, with a micro-bevel. Base at y = 0. */
  block(w: number, h: number, d: number, r = .02, bevel = .005) {
    const b = Math.min(bevel, h / 3, w / 4, d / 4);
    const shape = roundRect(w - 2 * b, d - 2 * b, Math.max(.002, r - b));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(.0005, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b,
      bevelSegments: this.full ? 2 : 1, curveSegments: this.full ? 4 : 2,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, b, 0);
    return g;
  }
  /** Vertical rounded panel facing +z (w × h, thickness t), centred on its own origin. */
  panel(w: number, h: number, t: number, r = .02, bevel = .004) {
    const shape = roundRect(w - 2 * bevel, h - 2 * bevel, Math.max(.002, r - bevel));
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(.0005, t - 2 * bevel), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
      bevelSegments: this.full ? 2 : 1, curveSegments: this.full ? 4 : 2,
    });
    g.translate(0, 0, -(t - 2 * bevel) / 2);
    return g;
  }
  /** Rounded-rectangle frame (outer w × d, rail width) of height h. */
  frame(w: number, d: number, width: number, h: number, r = .06) {
    const shape = roundRect(w, d, r);
    shape.holes.push(roundRect(w - 2 * width, d - 2 * width, Math.max(.004, r - width)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: this.full ? 6 : 3 });
    g.rotateX(-Math.PI / 2);
    return g;
  }
  box(w: number, h: number, d: number) { return new THREE.BoxGeometry(w, h, d); }
  /** Upright cylinder, base at y = 0. */
  cyl(r: number, h: number, segments = 24, top = r) {
    const g = new THREE.CylinderGeometry(top, r, h, this.full ? segments : Math.max(8, Math.round(segments * .6)));
    g.translate(0, h / 2, 0);
    return g;
  }
  /** Flat torus lying on the XZ plane. */
  ring(r: number, tube: number, segments = 32) {
    const g = new THREE.TorusGeometry(r, tube, this.full ? 8 : 5, this.full ? segments : Math.max(12, Math.round(segments * .6)));
    g.rotateX(Math.PI / 2);
    return g;
  }
  lathe(profile: [number, number][], segments = 36) {
    return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), this.full ? segments : Math.round(segments * .55));
  }
  hexBolt(r = .016) { return this.cyl(r, .008, 6); }
  /** A small rounded status light. */
  light(w = .026, h = .008, d = .006) { return new THREE.BoxGeometry(w, h, d); }
}

function roundRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2, rr = Math.min(r, w / 2, h / 2);
  s.moveTo(x + rr, y);
  s.lineTo(x + w - rr, y); s.quadraticCurveTo(x + w, y, x + w, y + rr);
  s.lineTo(x + w, y + h - rr); s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  s.lineTo(x + rr, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rr);
  s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
  return s;
}

/** Screen atlas tiles (columns × rows = 4 × 2). */
const TILE = { browser: [0, 0], dashboard: [1, 0], checkout: [2, 0], mobile: [3, 0], monitor: [0, 1] } as const;

/** A display plane whose UVs sample one atlas tile (optionally a centred sub-width for portrait screens). */
function screen(w: number, h: number, tile: keyof typeof TILE, portrait = false) {
  const g = new THREE.PlaneGeometry(w, h);
  const [c, r] = TILE[tile];
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const u0 = portrait ? .3 : 0, u1 = portrait ? .7 : 1;
  for (let i = 0; i < uv.count; i++) {
    const u = u0 + uv.getX(i) * (u1 - u0);
    uv.setXY(i, (c + u) / 4, 1 - (r + 1 - uv.getY(i)) / 2);
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Assemblies

/** A titanium footing that seats an assembly into the plate. */
function footing(k: Kit, w: number, d: number) {
  k.add("metal", k.block(w + .04, .012, d + .04, .025, .004));
}

/**
 * A console display: a titanium base and hinge barrel, the screen tilted back about the hinge (`lean`, radians
 * from upright) so it faces the elevated camera and stays low enough for the closest framing, with a rear strut.
 */
function display(k: Kit, tile: keyof typeof TILE, w = .58, h = .36, lean = 1.08) {
  const hinge = { y: .032, z: .06 };
  k.add("metal", k.block(w * .62, .014, .2, .035, .005), 0, 0, -.02);
  k.add("metal", new THREE.CylinderGeometry(.013, .013, w * .5, k.full ? 14 : 8), 0, hinge.y, hinge.z, 0, 0, Math.PI / 2);
  // Rear strut from the base to the back of the screen at 60% of its height.
  const along = h * .6;
  const backY = hinge.y + along * Math.cos(lean), backZ = hinge.z - along * Math.sin(lean) - .02;
  const strut = Math.hypot(backY, backZ - (-.1));
  k.add("metal", k.box(.03, strut, .012), 0, backY / 2, (backZ - .1) / 2, Math.atan2(backZ + .1, backY));
  const t = .028;
  k.at(0, hinge.y, hinge.z, -lean, 0, 0, () => {
    k.add("body", k.panel(w, h, t, .022, .005), 0, h / 2, 0);
    k.add("glass", screen(w - .036, h - .05, tile), 0, h / 2 + .006, t / 2 + .0015);
    k.add("metal", k.box(w * .22, .008, .004), 0, .013, t / 2 + .002);
    k.add("led", k.light(.016, .006, .004), w / 2 - .04, .013, t / 2 + .002);
    k.add("metal", k.box(.14, .11, .01), 0, h / 2, -t / 2 - .004);
  });
}

function build(kind: Kind, k: Kit) {
  switch (kind) {
    // ---- Interface ----
    case "browser": display(k, "browser"); break;
    case "dashboard": display(k, "dashboard", .62, .37); break;
    case "checkout": display(k, "checkout", .5, .34); break;
    case "monitor": display(k, "monitor", .38, .24, .5); break;
    case "mobile": {
      // A phone in a machined dock.
      // A phone resting in a machined cradle, tilted back like the displays.
      k.add("metal", k.block(.26, .03, .26, .03, .006), 0, 0, -.06);
      k.add("dark", k.box(.21, .006, .03), 0, .029, .04);
      k.at(0, .03, .04, -1.08, 0, 0, () => {
        k.add("body", k.panel(.2, .38, .022, .032, .005), 0, .19, 0);
        k.add("glass", screen(.18, .34, "mobile", true), 0, .19, .0125);
        k.add("dark", k.box(.05, .006, .002), 0, .367, .0125);
        k.add("metal", k.box(.004, .05, .012), .101, .27, 0);
      });
      // Rear strut: from the cradle to the back of the phone.
      k.add("metal", k.box(.03, .142, .012), 0, .067, -.143, -.33);
      k.add("led", k.light(.018, .006, .004), .1, .03, .07);
      break;
    }
    case "controls": {
      // Navigation and input: a tray with a recessed track, three keys and a status light.
      k.add("body", k.block(.46, .036, .15, .035, .006));
      k.add("dark", k.block(.36, .004, .062, .028, .0015), -.03, .034, 0);
      for (const x of [-.13, -.03, .07]) k.add("metal", k.cyl(.02, .012, 16), x, .036, 0);
      k.add("led", k.light(.03, .006, .012), .18, .036, 0);
      break;
    }

    // ---- Integrations ----
    case "gateway": {
      // API gateway: finned housing with a bank of four service ports.
      footing(k, .52, .38);
      k.add("body", k.block(.52, .15, .38, .03, .008), 0, .012, 0);
      k.add("metal", k.block(.46, .012, .32, .02, .003), 0, .162, 0);
      const fins = k.full ? 6 : 3;
      for (let i = 0; i < fins; i++) k.add("metal", k.box(.42, .044, .01), 0, .196, -.12 + i * .24 / (fins - 1));
      for (const x of [-.165, -.055, .055, .165]) {
        k.add("dark", k.box(.074, .044, .012), x, .085, .196);
        if (k.full) k.add("copper", k.box(.05, .007, .004), x, .072, .2);
      }
      k.add("led", k.light(), .2, .135, .2);
      break;
    }
    case "payments": {
      // Payment processor: a package with contact leads and a card-chip contact face.
      k.add("body", k.block(.34, .05, .34, .014, .004), 0, .03, 0);
      const leads = k.full ? 7 : 4;
      for (let i = 0; i < leads; i++) {
        const t = -.13 + i * .26 / (leads - 1);
        k.add("copper", k.box(.018, .008, .05), t, .045, .18);
        k.add("copper", k.box(.018, .008, .05), t, .045, -.18);
        k.add("copper", k.box(.05, .008, .018), .18, .045, t);
        k.add("copper", k.box(.05, .008, .018), -.18, .045, t);
      }
      k.add("metal", k.block(.19, .008, .15, .02, .002), 0, .08, 0);
      for (const [x, z] of [[-.045, -.045], [-.045, 0], [-.045, .045], [.045, -.045], [.045, 0], [.045, .045]]) k.add("copper", k.box(.07, .004, .036), x, .088, z);
      k.add("led", k.light(), .13, .081, .13);
      break;
    }
    case "queue": {
      // Messaging: a stack of message trays on titanium spacers, with a relay mast.
      footing(k, .4, .3);
      for (let i = 0; i < 3; i++) {
        const y = .012 + i * .075;
        k.add("body", k.block(.4, .055, .3, .03, .006), 0, y, 0);
        k.add("dark", k.box(.26, .012, .004), -.04, y + .028, .151);
        k.add("led", k.light(.022, .007, .004), .15, y + .028, .152);
        if (i < 2) for (const [x, z] of [[-.17, -.12], [.17, -.12], [-.17, .12], [.17, .12]]) k.add("metal", k.cyl(.012, .02, 10), x, y + .055, z);
      }
      k.add("metal", k.block(.36, .01, .26, .025, .003), 0, .237, 0);
      k.add("metal", k.cyl(.007, .1, 8), .13, .247, -.08);
      k.add("copper", new THREE.SphereGeometry(.016, 12, 8), .13, .355, -.08);
      break;
    }
    case "webhook": {
      // Webhook: an event relay with a hook-shaped receiver.
      footing(k, .32, .32);
      k.add("body", k.cyl(.15, .09, 28), 0, .012, 0);
      k.add("metal", k.cyl(.155, .016, 28), 0, .07, 0);
      k.add("metal", k.cyl(.06, .02, 20), 0, .102, 0);
      const hook = new THREE.TorusGeometry(.085, .017, k.full ? 10 : 6, k.full ? 30 : 16, Math.PI * 1.35);
      hook.rotateZ(-Math.PI / 2);
      k.add("metal", hook, 0, .122 + .085, 0);
      const end = -Math.PI / 2 + Math.PI * 1.35;
      k.add("copper", new THREE.SphereGeometry(.024, 12, 8), Math.cos(end) * .085, .207 + Math.sin(end) * .085, 0);
      k.add("led", k.light(), .0, .05, .152);
      break;
    }
    case "exchange": {
      // Data exchange: two endpoints joined by a coupling, each with copper contact bands.
      footing(k, .46, .22);
      for (const x of [-.13, .13]) {
        k.add("body", k.cyl(.09, .16, 24), x, .012, 0);
        k.add("metal", k.cyl(.092, .012, 24), x, .172, 0);
        k.add("copper", k.cyl(.093, .01, 24), x, .07, 0);
        k.add("led", k.light(.018, .006, .004), x, .13, .092);
      }
      k.add("metal", new THREE.CylinderGeometry(.024, .024, .1, k.full ? 14 : 8), 0, .11, 0, 0, 0, Math.PI / 2);
      k.add("metal", k.cyl(.034, .03, 14), 0, .095, 0);
      break;
    }
    case "connector": {
      // External service connector: the plug (the socket it seats into is part of the plate).
      k.add("body", k.block(.24, .13, .2, .03, .007), 0, .035, 0);
      for (const x of [-.06, .06]) k.add("copper", k.box(.03, .05, .012), x, .02, 0);
      k.add("metal", k.cyl(.034, .055, 16), 0, .165, 0);
      k.add("metal", k.cyl(.02, .06, 12), 0, .22, 0);
      k.add("dark", k.box(.16, .01, .004), 0, .1, .101);
      k.add("led", k.light(), .08, .14, .101);
      break;
    }

    // ---- Access ----
    case "boundary": {
      // The trust boundary: a continuous machined rail with a titanium cap.
      k.add("body", k.frame(2.7, 1.6, .045, .07, .1));
      k.add("metal", k.frame(2.7, 1.6, .02, .006, .1), 0, .07, 0);
      break;
    }
    case "auth": {
      // Authentication module: a recessed pocket holding a titanium shield with a keyway.
      footing(k, .42, .3);
      k.add("body", k.block(.42, .13, .3, .03, .008), 0, .012, 0);
      k.add("dark", k.block(.26, .004, .22, .025, .0015), 0, .14, 0);
      const shield = new THREE.ExtrudeGeometry(shieldShape(.15, .18), { depth: .01, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 1, curveSegments: k.full ? 6 : 3 });
      shield.rotateX(-Math.PI / 2);
      k.add("metal", shield, 0, .147, 0);
      k.add("dark", k.cyl(.012, .006, 12), 0, .16, -.012);
      k.add("dark", k.box(.008, .006, .03), 0, .163, .01);
      k.add("led", k.light(), .17, .09, .151);
      break;
    }
    case "vault": {
      // Encrypted vault: a banded drum with a combination dial and handle.
      footing(k, .34, .34);
      k.add("body", k.cyl(.16, .2, 32), 0, .012, 0);
      k.add("metal", k.cyl(.165, .014, 32), 0, .02, 0);
      k.add("metal", k.cyl(.165, .014, 32), 0, .196, 0);
      k.at(0, .112, .16, Math.PI / 2, 0, 0, () => {
        k.add("metal", k.cyl(.075, .018, 28), 0, 0, 0);
        k.add("metal", new THREE.TorusGeometry(.078, .007, 6, k.full ? 28 : 14), 0, .018, 0, Math.PI / 2);
        for (let i = 0; i < 3; i++) k.add("metal", k.box(.012, .012, .07), 0, .026, 0, 0, i * Math.PI / 3);
        if (k.full) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.add("copper", k.box(.01, .004, .006), Math.cos(a) * .09, .002, Math.sin(a) * .09, 0, -a); }
      });
      k.add("led", k.light(), 0, .212, .1);
      break;
    }
    case "gate": {
      // Access gateway: titanium posts and a lintel with a key slot, straddling the boundary.
      for (const x of [-.17, .17]) k.add("metal", k.block(.05, .22, .05, .01, .004), x, 0, 0);
      k.add("body", k.block(.42, .05, .08, .015, .005), 0, .22, 0);
      k.add("dark", k.box(.08, .014, .006), 0, .245, .041);
      k.add("led", k.light(.02, .006, .004), .14, .245, .041);
      break;
    }
    case "permissions": {
      // Permission controls: a bank of three switches in their slots.
      k.add("body", k.block(.42, .05, .13, .025, .006));
      for (const [x, tilt] of [[-.12, .35], [0, -.35], [.12, .35]] as const) {
        k.add("dark", k.box(.04, .004, .07), x, .05, 0);
        k.add("metal", k.box(.024, .06, .02), x, .072, 0, tilt);
      }
      k.add("led", k.light(), .18, .05, .066);
      break;
    }

    // ---- Data ----
    case "database": dataDrums(k, 3, .2); break;
    case "replica": dataDrums(k, 2, .17); break;
    case "recovery": {
      dataDrums(k, 2, .18);
      // The snapshot clamp: recovery tooling around the store.
      k.add("metal", k.ring(.195, .012, 36), 0, .112, 0);
      for (const a of [0, Math.PI]) k.add("metal", k.box(.03, .05, .03), Math.cos(a) * .2, .09, Math.sin(a) * .2);
      break;
    }
    case "backup": {
      // Backup: a reel in a titanium cradle.
      k.add("metal", k.block(.36, .03, .3, .03, .006));
      for (const x of [-.16, .16]) k.add("metal", k.block(.03, .17, .2, .012, .004), x, .03, 0);
      k.add("body", new THREE.CylinderGeometry(.085, .085, .26, k.full ? 28 : 16), 0, .2, 0, 0, 0, Math.PI / 2);
      for (const x of [-.12, .12]) k.add("metal", new THREE.CylinderGeometry(.14, .14, .014, k.full ? 32 : 18), x, .2, 0, 0, 0, Math.PI / 2);
      k.add("copper", new THREE.CylinderGeometry(.018, .018, .36, 10), 0, .2, 0, 0, 0, Math.PI / 2);
      k.add("copper", k.ring(.086, .006, 28).rotateZ(Math.PI / 2), 0, .2, 0);
      k.add("led", k.light(), .12, .03, .151);
      break;
    }

    // ---- Delivery ----
    case "pipeline": {
      // The CI/CD track the stages ride on.
      for (const z of [-.075, .075]) k.add("metal", k.box(2.9, .02, .026), 0, .01, z);
      if (k.full) for (let i = 0; i < 10; i++) k.add("dark", k.box(.03, .008, .2), -1.35 + i * .3, .004, 0);
      break;
    }
    case "build": case "test": case "release": {
      k.add("body", k.block(.34, .11, .24, .025, .007), 0, .02, 0);
      k.add("dark", k.box(.24, .01, .004), 0, .065, .121);
      k.add("led", k.light(), .13, .09, .121);
      if (kind === "build") {
        const gear = new THREE.ExtrudeGeometry(gearShape(.075, .058, 10, .02), { depth: .018, bevelEnabled: false, curveSegments: 8 });
        gear.rotateX(-Math.PI / 2);
        k.add("metal", gear, 0, .13, 0);
        k.add("copper", k.cyl(.012, .022, 10), 0, .13, 0);
      } else if (kind === "test") {
        k.add("metal", k.block(.14, .02, .1, .01, .003), 0, .13, 0);
        for (const [x, z] of [[-.035, -.025], [.035, -.025], [-.035, .025], [.035, .025]]) k.add("copper", k.cyl(.009, .05, 8, .004), x, .15, z);
      } else {
        k.add("metal", k.cyl(.04, .02, 18), -.06, .13, 0);
        k.add("metal", k.cyl(.009, .09, 8), .02, .15, 0, 0, 0, -.6);
        k.add("copper", new THREE.SphereGeometry(.02, 12, 8), .07, .216, 0);
      }
      break;
    }
    case "servers": {
      // Server assembly: three blades in a titanium rack, with vents, handles and status lights.
      for (const [x, z] of [[-.245, -.145], [.245, -.145], [-.245, .145], [.245, .145]]) k.add("metal", k.box(.02, .31, .02), x, .155, z);
      for (let i = 0; i < 3; i++) {
        const y = .012 + i * .098;
        k.add("body", k.block(.46, .082, .28, .012, .004), 0, y, 0);
        if (k.full) for (let v = 0; v < 6; v++) k.add("dark", k.box(.024, .04, .004), -.17 + v * .04, y + .041, .141);
        else k.add("dark", k.box(.22, .04, .004), -.06, y + .041, .141);
        k.add("led", k.light(.018, .006, .004), .14, y + .05, .142);
        k.add("led", k.light(.018, .006, .004), .175, y + .05, .142);
        for (const x of [-.215, .215]) k.add("metal", k.box(.008, .05, .012), x, y + .041, .146);
      }
      break;
    }
    case "deployRail": {
      // The deploy rail on either side of the bridge.
      for (const x of [-.97, .97]) {
        k.add("body", k.block(1, .05, .1, .015, .005), x, 0, 0);
        k.add("copper", k.box(.03, .03, .08), x - Math.sign(x) * .515, .012, 0);
      }
      break;
    }
    case "bridge": {
      // The coupling to production: a rail section with a hub the handover signal runs straight through.
      for (const x of [-.29, .29]) k.add("body", k.block(.36, .05, .1, .015, .005), x, 0, 0);
      k.add("metal", k.ring(.075, .02, 32), 0, .03, 0);
      for (const x of [-.47, .47]) k.add("copper", k.box(.02, .03, .07), x, .012, 0);
      k.add("led", k.light(.018, .006, .004), .2, .05, .051);
      break;
    }
  }
}

/** Data family: stacked drums separated by machined grooves, titanium bands, ports on the cap. */
function dataDrums(k: Kit, drums: number, r: number) {
  footing(k, r * 2, r * 2);
  const h = .085, gap = .016;
  const profile: [number, number][] = [[0, 0], [r - .01, 0], [r, .008]];
  for (let i = 0; i < drums; i++) {
    const y0 = i * (h + gap);
    profile.push([r, y0 + h - .01], [r - .012, y0 + h]);
    if (i < drums - 1) profile.push([r - .018, y0 + h + .002], [r - .018, y0 + h + gap - .002], [r - .012, y0 + h + gap], [r, y0 + h + gap + .01]);
  }
  const top = drums * h + (drums - 1) * gap;
  profile.push([r - .03, top + .006], [0, top + .006]);
  k.add("body", k.lathe(profile, 40), 0, .012, 0);
  for (let i = 0; i < drums - 1; i++) k.add("metal", k.ring(r - .014, .006, 40), 0, .012 + i * (h + gap) + h + gap / 2, 0);
  k.add("metal", k.ring(r - .03, .007, 40), 0, .012 + top + .006, 0);
  for (const a of [0, 2.1, 4.2]) k.add("copper", k.cyl(.012, .026, 10), Math.cos(a) * r * .45, .012 + top + .004, Math.sin(a) * r * .45);
  k.add("led", k.light(.03, .007, .006), 0, .012 + top - .03, r + .001);
}

function shieldShape(w: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(0, h / 2);
  s.lineTo(w / 2, h / 2 - .022);
  s.lineTo(w / 2, 0);
  s.quadraticCurveTo(w / 2, -h / 3, 0, -h / 2);
  s.quadraticCurveTo(-w / 2, -h / 3, -w / 2, 0);
  s.lineTo(-w / 2, h / 2 - .022);
  s.closePath();
  return s;
}

function gearShape(outer: number, inner: number, teeth: number, hole: number) {
  const s = new THREE.Shape();
  const steps = teeth * 4;
  for (let i = 0; i <= steps; i++) {
    const a = i / steps * Math.PI * 2;
    const r = i % 4 === 1 || i % 4 === 2 ? outer : inner;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const h = new THREE.Path();
  h.absarc(0, 0, hole, 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}

/** Parts that belong to the plate under a moving assembly, so they stay put while it moves. */
function fixedFor(kind: Kind, k: Kit) {
  if (kind === "payments") {
    // The processor's socket: a titanium frame with copper landing pads.
    k.add("metal", k.frame(.46, .46, .045, .03, .02));
    k.add("dark", k.block(.37, .004, .37, .01, .0015), 0, .001, 0);
  } else if (kind === "connector") {
    // The external service socket the plug seats into.
    k.add("metal", k.block(.3, .035, .26, .025, .006));
    for (const x of [-.06, .06]) k.add("dark", k.box(.044, .004, .026), x, .0352, 0);
  } else if (kind === "checkout") {
    // The display's footing stays on the plate, marking where it belongs.
    k.add("dark", k.block(.28, .003, .17, .035, .001), 0, 0, -.03);
  }
}

export interface BuiltComponent { spec: ComponentSpec; parts: Parts; fixed: Parts }

/** Build one assembly (moving parts) and its plate-fixed parts, in component-local space. */
export function buildComponent(spec: ComponentSpec, detail: Detail): BuiltComponent {
  const k = new Kit(detail);
  build(spec.kind, k);
  const parts = k.merged();
  fixedFor(spec.kind, k);
  return { spec, parts, fixed: k.merged() };
}

/** Machined plate details shared by all five layers (top at y = +h/2, bottom at -h/2). */
export function buildPlate(detail: Detail): Parts {
  const k = new Kit(detail);
  const top = SLAB.h / 2, bottom = -SLAB.h / 2;
  // A precision edge band inset around the top face, and fine seams around the sides.
  k.add("metal", k.frame(SLAB.w - .1, SLAB.d - .1, .028, .005, .08), 0, top, 0);
  k.add("metal", k.box(SLAB.w - .1, .006, .004), 0, 0, SLAB.d / 2 + .001);
  k.add("metal", k.box(SLAB.w - .1, .006, .004), 0, 0, -SLAB.d / 2 - .001);
  k.add("metal", k.box(.004, .006, SLAB.d - .1), SLAB.w / 2 + .001, 0, 0);
  k.add("metal", k.box(.004, .006, SLAB.d - .1), -SLAB.w / 2 - .001, 0, 0);
  // Fasteners away from the conduit corners.
  for (const [x, z] of [[1.7, 1.1], [-1.7, -1.1], [0, 1.12], [0, -1.12], [1.72, 0], [-1.72, 0]]) k.add("metal", k.hexBolt(), x, top, z);
  // Sockets where the conduits and the signal pass between layers, and the central port on the axis.
  for (const [x, z] of [COLUMN_A, COLUMN_B, [0, 0]]) {
    for (const y of [top, bottom]) {
      const sign = y > 0 ? 1 : -1;
      k.add("metal", k.ring(.052, .013, 28), x, y + sign * .004, z);
      k.add("dark", k.cyl(.04, .003, 20), x, y - (sign < 0 ? .003 : 0), z);
    }
  }
  return k.merged();
}

/** Copper pathways on each plate: where the layer's assemblies connect to each other and to the conduits. */
const TRACES: [number, number][][][] = [
  // Interface: the entry port runs straight to column A (the signal rides this trace); a bus joins the screens and controls.
  [[[0, 0], [-1.55, 1.02]], [[0, 0], [0, .38]], [[-1.2, .1], [-1.2, .38], [1.2, .38], [1.2, .1]], [[-.4, .38], [-.4, .1]], [[.4, .38], [.4, .1]], [[-.6, .38], [-.6, .66]], [[.2, .38], [.2, .66]], [[1.0, .38], [1.0, .66]]],
  [[[-1.1, -.28], [-1.1, 0], [1.1, 0], [1.1, -.28]], [[0, -.24], [0, .3]], [[-1.1, 0], [-1.1, .3]], [[1.1, 0], [1.1, .32]], [[1.55, -1.02], [1.32, -1.02], [1.32, -.5]]],
  [[[-.62, .08], [-.62, .55], [0, .55], [0, .76]], [[.62, .08], [.62, .55], [0, .55]], [[0, -.48], [0, -.3], [-.4, -.3]]],
  [[[-1.15, .2], [-1.15, .42], [1.15, .42], [1.15, .2]], [[-.38, .2], [-.38, .42]], [[.38, .2], [.38, .42]], [[-1.55, 1.02], [-1.55, .42], [-1.15, .42]]],
  [[[-.9, -.5], [-.9, -.3], [.9, -.3], [.9, -.5]], [[0, -.5], [0, -.3]], [[-1.0, .3], [-1.0, .12]], [[1.0, .3], [1.0, .12]], [[1.55, -1.02], [1.55, -.3], [.9, -.3]]],
];

export function buildTraces(layer: number, detail: Detail) {
  const k = new Kit(detail);
  const y = SLAB.h / 2 + .002, w = .016, t = .004;
  for (const path of TRACES[layer]) {
    for (let i = 1; i < path.length; i++) {
      const [x0, z0] = path[i - 1], [x1, z1] = path[i];
      const length = Math.hypot(x1 - x0, z1 - z0) + w;
      k.add("copper", k.box(length, t, w), (x0 + x1) / 2, y, (z0 + z1) / 2, 0, -Math.atan2(z1 - z0, x1 - x0));
    }
    for (const [x, z] of [path[0], path[path.length - 1]]) k.add("copper", k.cyl(.018, t, 12), x, y - t / 2, z);
  }
  return k.merged().copper!;
}

// ---------------------------------------------------------------------------------------------
// Procedural textures (generated once, small)

/** A matcap: a lit sphere rendered in code. Warm key from the upper right, the scene's lavender rim. */
export function matcap(palette: { base: [number, number, number]; key: [number, number, number]; spec: [number, number, number]; brushed: number }) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(size, size);
  const key = new THREE.Vector3(.55, .6, .58).normalize();
  const half = new THREE.Vector3(.35, .45, 1).normalize();
  const rim = [0.72, 0.64, 0.92];
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const x = (px + .5) / size * 2 - 1, y = 1 - (py + .5) / size * 2;
    const rr = x * x + y * y;
    const i = (py * size + px) * 4;
    if (rr > 1) { image.data[i + 3] = 0; continue; }
    const z = Math.sqrt(1 - rr);
    const diffuse = Math.max(0, x * key.x + y * key.y + z * key.z);
    const specular = Math.pow(Math.max(0, x * half.x + y * half.y + z * half.z), 48);
    const fresnel = Math.pow(1 - z, 3) * Math.max(0, -x * .6 - y * .3 + .4);
    const streak = 1 + palette.brushed * Math.sin(py * 1.7 + Math.sin(px * .05) * 3) * .5;
    for (let c = 0; c < 3; c++) {
      const value = (palette.base[c] * (.35 + .65 * diffuse) * streak + palette.key[c] * diffuse * .25 + palette.spec[c] * specular * .9 + rim[c] * fresnel * .45) * 255;
      image.data[i + c] = Math.min(255, value);
    }
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Simplified, text-free interfaces for the displays (4 × 2 tiles of 256 px). */
export function screenAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024; canvas.height = 512;
  const c = canvas.getContext("2d")!;
  const ink = { bg: "#13121a", panel: "#24212c", line: "#3b3545", ivory: "#e9dccf", amber: "#ffb46e", lavender: "#c5b1e9", dim: "#6c6274" };
  const rect = (x: number, y: number, w: number, h: number, fill: string, r = 6) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const tile = (col: number, row: number, draw: (x: number, y: number) => void) => { c.save(); c.translate(col * 256, row * 256); rect(0, 0, 256, 256, ink.bg, 0); draw(0, 0); c.restore(); };

  // Web application in a browser window.
  tile(0, 0, () => {
    rect(0, 0, 256, 34, ink.panel, 0);
    for (const [i, col] of [ink.amber, ink.dim, ink.dim].entries()) { c.fillStyle = col; c.beginPath(); c.arc(16 + i * 14, 17, 4.5, 0, Math.PI * 2); c.fill(); }
    rect(62, 10, 150, 14, ink.line, 7);
    rect(18, 50, 220, 70, ink.panel, 8);
    rect(30, 66, 110, 12, ink.ivory, 4); rect(30, 86, 80, 8, ink.dim, 4); rect(30, 100, 46, 12, ink.amber, 6);
    for (let i = 0; i < 3; i++) { rect(18 + i * 76, 134, 68, 100, ink.panel, 8); rect(28 + i * 76, 146, 40, 6, ink.lavender, 3); rect(28 + i * 76, 160, 48, 5, ink.dim, 3); rect(28 + i * 76, 172, 36, 5, ink.dim, 3); }
  });
  // Customer dashboard.
  tile(1, 0, () => {
    rect(0, 0, 44, 256, ink.panel, 0);
    for (let i = 0; i < 5; i++) rect(12, 20 + i * 28, 20, 12, i === 1 ? ink.amber : ink.line, 4);
    for (let i = 0; i < 3; i++) { rect(56 + i * 66, 16, 58, 44, ink.panel, 6); rect(64 + i * 66, 28, 30, 10, i === 0 ? ink.amber : ink.ivory, 3); rect(64 + i * 66, 44, 40, 5, ink.dim, 3); }
    rect(56, 72, 190, 100, ink.panel, 8);
    c.strokeStyle = ink.amber; c.lineWidth = 3; c.beginPath();
    [[66, 150], [96, 128], [126, 136], [156, 104], [186, 112], [216, 88], [236, 94]].forEach(([x, y], i) => { if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke();
    for (let i = 0; i < 8; i++) rect(62 + i * 23, 236 - (18 + (i * 37) % 44), 14, 18 + (i * 37) % 44, i % 3 ? ink.line : ink.lavender, 3);
  });
  // Checkout and form flow.
  tile(2, 0, () => {
    for (let i = 0; i < 3; i++) { c.fillStyle = i < 2 ? ink.amber : ink.line; c.beginPath(); c.arc(70 + i * 58, 26, 8, 0, Math.PI * 2); c.fill(); if (i < 2) rect(78 + i * 58, 24, 42, 4, i < 1 ? ink.amber : ink.line, 2); }
    for (let i = 0; i < 4; i++) { rect(36, 54 + i * 40, 60, 6, ink.dim, 3); rect(36, 64 + i * 40, 184, 18, ink.panel, 5); }
    rect(36, 220, 184, 24, ink.amber, 12);
  });
  // Mobile application (portrait, drawn in the tile's central band).
  tile(3, 0, () => {
    rect(80, 8, 96, 8, ink.line, 4);
    rect(80, 26, 96, 50, ink.panel, 8); rect(88, 38, 50, 8, ink.ivory, 3); rect(88, 52, 30, 12, ink.amber, 5);
    for (let i = 0; i < 4; i++) { rect(80, 86 + i * 34, 96, 28, ink.panel, 6); rect(88, 96 + i * 34, 16, 8, i === 0 ? ink.lavender : ink.line, 3); rect(110, 97 + i * 34, 54, 6, ink.dim, 3); }
    rect(80, 226, 96, 22, ink.panel, 6);
    for (let i = 0; i < 4; i++) rect(90 + i * 22, 233, 10, 8, i === 0 ? ink.amber : ink.dim, 3);
  });
  // Monitoring: service health over time.
  tile(0, 1, () => {
    rect(14, 14, 228, 150, ink.panel, 8);
    c.strokeStyle = ink.lavender; c.lineWidth = 3; c.beginPath();
    for (let x = 0; x <= 200; x += 10) { const y = 100 - Math.sin(x / 22) * 18 - (x > 150 ? 8 : 0); if (x) c.lineTo(28 + x, y); else c.moveTo(28 + x, y); } c.stroke();
    c.strokeStyle = ink.amber; c.lineWidth = 2; c.beginPath(); c.moveTo(28, 140); c.lineTo(228, 140); c.stroke();
    for (let i = 0; i < 4; i++) { rect(14 + i * 58, 178, 50, 62, ink.panel, 6); c.fillStyle = i === 3 ? ink.amber : ink.lavender; c.beginPath(); c.arc(39 + i * 58, 200, 7, 0, Math.PI * 2); c.fill(); rect(24 + i * 58, 220, 30, 5, ink.dim, 3); }
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
