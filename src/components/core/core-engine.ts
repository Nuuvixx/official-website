// Procedural "System Core" scene. Loaded on demand by SystemCore; never part of the initial bundle.
// Renders only when asked (update()), owns no animation loop, and releases every GPU resource in dispose().
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { coreState, INSPECT_SIGNAL_PHASES, LAYERS, layerStatus, seg, signalPhase, SIGNAL_PHASES, SIGNAL_ROUTE_END, type CoreState, type Story } from "./core-timeline";
import { homePose, layerY, panelPose, rootOffset, stackSpacing, type Pose } from "./core-pose";
import { CORE_FOV, FLOOR_Y, RELEASE_RING_RADIUS, SIGNAL_ENTRY_RISE, SIGNAL_OUTPUT, frameCoreCamera, projectFraction, setCoreViewport, type Layout } from "./core-camera";
import { SIGNAL_STROKE } from "../motion/signal";
import { buildApplication, buildComponent, buildPlate, buildTraces, COLUMN_A, COLUMN_B, LAYER_COMPONENTS, ROLES, screenAtlas, SLAB, type ComponentSpec, type Detail, type Parts, type Role } from "./core-components";

// Vertical conduits between neighbouring layers: [gap, x, z, broken].
const CONDUITS: [number, number, number, boolean][] = [
  [0, -1.55, 1.02, false], [0, 1.55, -1.02, true], [1, -1.55, 1.02, false], [1, 1.55, -1.02, false],
  [2, -1.55, 1.02, false], [2, 1.55, -1.02, false], [3, -1.55, 1.02, true], [3, 1.55, -1.02, false],
];

const COPPER = new THREE.Color(1, .27, .06);
const IVORY = new THREE.Color(1, .8, .55);
const VERIFIED = new THREE.Color(1, .83, .62);
const AMBER = new THREE.Color(1, .66, .32);
// Material language (see core-components). Base colours are linear multipliers on the shared look.
const BODY = new THREE.Color("#38322e");
const METAL = new THREE.Color("#d3bfa5");
const COPPER_TONE = new THREE.Color("#d39a76");
const FAULT_BASE = new THREE.Color("#5a2312");
const LED_IDLE = new THREE.Color(.55, .47, .4);
const LED_FINDING = new THREE.Color(1, .45, .12);
// Screens glow softly through the smoked glass.
const GLASS_GLOW = 1.30;

function gradientTexture(stops: [number, string][], size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function scanTexture() {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const edge = Math.min(x, y, size - 1 - x, size - 1 - y) / (size / 2);
    const grid = (x % 16 === 0 || y % 16 === 0) ? .07 : 0;
    const a = Math.min(1, .02 + Math.pow(1 - edge, 14) * .95 + grid);
    const i = (y * size + x) * 4;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = 255;
    image.data[i + 3] = a * 255;
  }
  ctx.putImageData(image, 0, 0);
  return new THREE.CanvasTexture(canvas);
}

// ---- Model inventory (structured tests read it through canvas.coreModel()) ----
const PROBE = new THREE.Vector3();
/** Distance in the XZ plane from (px, pz) to triangle abc; 0 when the point lies inside it. */
function planarDistance(px: number, pz: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) {
  const cross = (x0: number, z0: number, x1: number, z1: number) => (x1 - x0) * (pz - z0) - (z1 - z0) * (px - x0);
  const d0 = cross(a.x, a.z, b.x, b.z), d1 = cross(b.x, b.z, c.x, c.z), d2 = cross(c.x, c.z, a.x, a.z);
  if ((d0 >= 0 && d1 >= 0 && d2 >= 0) || (d0 <= 0 && d1 <= 0 && d2 <= 0)) return 0;
  const edge = (p: THREE.Vector3, q: THREE.Vector3) => {
    const dx = q.x - p.x, dz = q.z - p.z, length = dx * dx + dz * dz;
    const t = length > 1e-12 ? Math.min(1, Math.max(0, ((px - p.x) * dx + (pz - p.z) * dz) / length)) : 0;
    return Math.hypot(px - p.x - t * dx, pz - p.z - t * dz);
  };
  return Math.min(edge(a, b), edge(b, c), edge(c, a));
}

/**
 * Where an assembly sits at rest (layer-local, via `matrix`): its extent, and how close any of its
 * surfaces comes, seen from above, to the conduit columns and to the central axis the handover
 * signal drops through. Probes only assemblies whose bounds come near a column or the axis.
 */
function describe(spec: ComponentSpec, parts: Parts[], matrix: THREE.Matrix4) {
  const box = new THREE.Box3();
  const geometries = parts.flatMap(p => ROLES.map(role => p[role]).filter((g): g is THREE.BufferGeometry => Boolean(g)));
  for (const geometry of geometries) {
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) box.expandByPoint(PROBE.fromBufferAttribute(position, i).applyMatrix4(matrix));
  }
  const probes = [[0, 0], COLUMN_A, COLUMN_B].map(([x, z]) => {
    const near = x >= box.min.x - .2 && x <= box.max.x + .2 && z >= box.min.z - .2 && z <= box.max.z + .2;
    let closest = Infinity;
    if (near) {
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      for (const geometry of geometries) {
        const position = geometry.attributes.position;
        for (let i = 0; i + 2 < position.count; i += 3) {
          a.fromBufferAttribute(position, i).applyMatrix4(matrix);
          b.fromBufferAttribute(position, i + 1).applyMatrix4(matrix);
          c.fromBufferAttribute(position, i + 2).applyMatrix4(matrix);
          closest = Math.min(closest, planarDistance(x, z, a, b, c));
        }
      }
    }
    return closest;
  });
  const round = (v: number) => Math.round(v * 1000) / 1000;
  const top = SLAB.h / 2;
  return {
    centre: box.getCenter(new THREE.Vector3()),
    size: box.getSize(new THREE.Vector3()),
    entry: {
      kind: spec.kind,
      height: round(box.max.y - top),
      inPlate: box.min.x >= -SLAB.w / 2 && box.max.x <= SLAB.w / 2 && box.min.z >= -SLAB.d / 2 && box.max.z <= SLAB.d / 2,
      // Columns carry conduits and the signal; nothing may stand within a conduit socket's reach of them.
      clearOfColumns: probes[1] >= .09 && probes[2] >= .09,
      clearOfAxis: probes[0] >= .1,
      // The one assembly built around the axis (the production bridge) must leave an open bore for the signal.
      onAxis: spec.kind === "bridge",
      axisClearance: round(Math.min(probes[0], 9)),
    },
  };
}

export interface ScreenPoint { x: number; y: number }

export interface CoreFrame {
  state: CoreState;
  /**
   * The homepage signal inside the model. `cursor` is the head's position along the route (0 = above
   * the stack, SIGNAL_ROUTE_END = on the release ring); `entry` and `exit` are where it enters and
   * leaves, in CSS pixels relative to the canvas, so the page can join its own line to them exactly.
   */
  signal: { progress: number; cursor: number; layer: number; cooling: number; entry: ScreenPoint; exit: ScreenPoint };
  /** Per layer, in CSS pixels relative to the canvas: label anchor point (right edge, centre height). */
  anchors: { x: number; y: number; visible: boolean }[];
}

export interface CoreEngine {
  /** `signalF` positions the signal independently of the scene (reduced motion shows the full route). */
  update(f: number, pointerX?: number, pointerY?: number, signalF?: number): CoreFrame;
  resize(width: number, height: number, layout: Layout): void;
  setPixelRatio(ratio: number): void;
  /** Where the signal enters (opening framing) and leaves (handover framing), as canvas fractions. */
  readonly signalPorts: { entry: ScreenPoint; exit: ScreenPoint };
  readonly pixelRatio: number;
  dispose(): void;
}

/** Yield to the main thread between setup steps so no single task blocks input. */
const yieldToMain = () => new Promise<void>(resolve => setTimeout(resolve, 0));

/** Summary of the modelled system at rest, for structured tests. */
interface ModelInventory {
  detail: Detail;
  layers: { id: string; findings: number; components: ReturnType<typeof describe>["entry"][] }[];
}

/**
 * `detail`: "lite" uses fewer segments and drops the finest hardware (phones).
 * `story`: "inspect" (homepage) brings each panel out for inspection in turn; "process" (Launch & Rescue)
 * shows the engagement steps on the stack itself.
 */
export async function createCoreEngine(canvas: HTMLCanvasElement, options: { pixelRatio: number; antialias: boolean; detail?: Detail; story?: Story }): Promise<CoreEngine> {
  const story: Story = options.story ?? "process";
  const phases = story === "inspect" ? INSPECT_SIGNAL_PHASES : SIGNAL_PHASES;
  performance.mark("core:create");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: options.antialias, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  let pixelRatio = options.pixelRatio;
  renderer.setPixelRatio(pixelRatio);

  performance.mark("core:renderer");
  await yieldToMain();
  // Direct lighting only: a PMREM environment cost ~550 ms of blocking shader work on first load.
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(CORE_FOV, 1, .1, 120);
  scene.add(new THREE.HemisphereLight(0xeee8e6, 0x26221f, 1.7));
  const key = new THREE.DirectionalLight(0xffcfa6, 1.9);
  key.position.set(5, 6, 4);
  const rim = new THREE.DirectionalLight(0xffdfbe, 2.1);
  rim.position.set(-6, 2.5, -5);
  const fill = new THREE.DirectionalLight(0xffd9bd, .55);
  fill.position.set(-3, 1, 6);
  scene.add(key, rim, fill);

  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(item: T) => { disposables.push(item); return item; };

  // Keep the concentric platform local to the model. The surrounding grid runs beyond it and
  // gradually dissolves into the shared page surface.
  const floor = new THREE.Group();
  floor.position.y = FLOOR_Y;
  const groundUniforms = { uPool: { value: .55 }, uVerify: { value: 0 } };
  const groundMaterial = track(new THREE.ShaderMaterial({
    uniforms: groundUniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vXZ;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vXZ = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uPool;
      uniform float uVerify;
      varying vec2 vXZ;
      float lineAt(vec2 coord) {
        vec2 g = abs(fract(coord - 0.5) - 0.5) / max(fwidth(coord), vec2(1e-4));
        return 1.0 - min(min(g.x, g.y), 1.0);
      }
      void main() {
        float r = length(vXZ);
        // Square grid, 0.9 units, fading out between r = 5 and r = 30.
        float grid = lineAt(vXZ / 0.9) * (1.0 - smoothstep(5.0, 30.0, r)) * 0.2;
        // The two engraved rings stay inside the camera's platform framing.
        float rc = r / 1.35;
        float ring = (1.0 - min(abs(fract(rc - 0.5) - 0.5) / max(fwidth(rc), 1e-4), 1.0)) * (1.0 - smoothstep(2.75, 3.0, r)) * 0.16;
        // Warm pool of light under the system; brightens toward the handover.
        float pool = exp(-r * r / 15.0) * uPool * 0.55;
        vec3 lineColor = mix(vec3(0.62, 0.45, 0.38), vec3(0.76, 0.63, 0.48), uVerify);
        float alpha = clamp(grid + ring + pool, 0.0, 1.0);
        vec3 color = (lineColor * (grid + ring) + vec3(1.0, 0.64, 0.38) * pool) / max(alpha, 1e-4);
        gl_FragColor = vec4(color, alpha);
      }`,
  }));
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(90, 90)), groundMaterial);
  ground.rotation.x = -Math.PI / 2;
  const shadow = new THREE.Mesh(track(new THREE.PlaneGeometry(6, 6)), track(new THREE.MeshBasicMaterial({
    map: track(gradientTexture([[0, "rgba(8,8,12,.75)"], [.6, "rgba(8,8,12,.25)"], [1, "rgba(8,8,12,0)"]])),
    transparent: true, depthWrite: false,
  })));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = .01;  // Release ring: echoes the amber ring on the hero robot and lights only when the system is handed over.
  const ringMaterial = track(new THREE.MeshBasicMaterial({ color: 0xffb56b, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }));
  const ring = new THREE.Mesh(track(new THREE.RingGeometry(RELEASE_RING_RADIUS - .06, RELEASE_RING_RADIUS, 128)), ringMaterial);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = .02;
  floor.add(ground, shadow, ring);
  scene.add(floor);

  // The system: five layers inside a yawing root. Each layer is a machined plate carrying its assemblies
  // (see core-components). Static parts are merged per material, so a layer costs one draw call per
  // material; the assemblies the story moves (findings) keep their own meshes and materials.
  const root = new THREE.Group();
  scene.add(root);
  // A software rasteriser (no GPU) gets the lighter model whatever the screen size.
  const gl = renderer.getContext();
  const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
  const software = /swiftshader|llvmpipe|softpipe|software/i.test(String(gl.getParameter(debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  const detail: Detail = software ? "lite" : options.detail ?? "full";
  if (software) {
    pixelRatio = Math.min(pixelRatio, .75);
    renderer.setPixelRatio(pixelRatio);
  }
  const slabGeometry = track(new RoundedBoxGeometry(SLAB.w, SLAB.h, SLAB.d, detail === "full" ? 3 : 2, .06));
  const slabMaterial = track(new THREE.MeshStandardMaterial({
    color: 0x302b26, metalness: .38, roughness: .27, transparent: !software, opacity: software ? 1 : .82,
  }));
  const bracketGeometry = track(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)));
  const bracketMaterial = track(new THREE.LineBasicMaterial({ color: 0xffb46e, transparent: true, opacity: 0 }));
  const riskMaterial = track(new THREE.LineBasicMaterial({ color: 0xd99a6c, transparent: true, opacity: 0 }));
  const atlas = track(screenAtlas(detail));
  const homeScratch: Pose = { position: new THREE.Vector3(), quaternion: new THREE.Quaternion() };
  const darkMaterial = track(new THREE.MeshStandardMaterial({ color: 0x151311, metalness: .25, roughness: .62 }));
  const metalMaterial = track(new THREE.MeshStandardMaterial({ color: METAL, metalness: .42, roughness: .31 }));
  type RoleMaterials = {
    body: THREE.MeshStandardMaterial; metal: THREE.MeshStandardMaterial; copper: THREE.MeshBasicMaterial;
    glass: THREE.MeshStandardMaterial; dark: THREE.MeshStandardMaterial; led: THREE.MeshBasicMaterial;
  };
  const roleMaterials = (): RoleMaterials => ({
    body: track(new THREE.MeshStandardMaterial({ color: BODY, metalness: .32, roughness: .41 })),
    metal: metalMaterial,
    copper: track(new THREE.MeshBasicMaterial({ color: COPPER_TONE, toneMapped: false })),
    glass: track(new THREE.MeshStandardMaterial({
      color: 0x15100c, metalness: .12, roughness: .25, emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: GLASS_GLOW,
    })),
    dark: darkMaterial,
    led: track(new THREE.MeshBasicMaterial({ color: LED_IDLE, toneMapped: false })),
  });

  const matrix = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();
  const tint = new THREE.Color();
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  const plate = buildPlate(detail);
  const inventory: ModelInventory = { detail, layers: [] };
  const layers = LAYER_COMPONENTS.map((specs, index) => {
    const group = new THREE.Group();
    const lists: Partial<Record<Role, THREE.BufferGeometry[]>> = {};
    const collect = (role: Role, geometry: THREE.BufferGeometry) => (lists[role] ??= []).push(geometry);
    for (const role of ROLES) if (plate[role]) collect(role, plate[role]!.clone());
    collect("copper", buildTraces(index));
    const materials = roleMaterials();
    const components: ModelInventory["layers"][number]["components"] = [];
    const faults: { spec: ComponentSpec; group: THREE.Group; materials: RoleMaterials; order: number; bracket: THREE.LineSegments; base: THREE.Vector3 }[] = [];
    for (const spec of specs) {
      const built = buildComponent(spec, detail);
      matrix.compose(pos.set(spec.x, SLAB.h / 2, spec.z), quat.setFromEuler(euler.set(0, spec.rot ?? 0, 0)), scale.set(1, 1, 1));
      const extent = describe(spec, [built.parts, built.fixed], matrix);
      components.push(extent.entry);
      for (const role of ROLES) if (built.fixed[role]) collect(role, built.fixed[role]!.applyMatrix4(matrix));
      if (!spec.fault) {
        for (const role of ROLES) if (built.parts[role]) collect(role, built.parts[role]!.applyMatrix4(matrix));
        continue;
      }
      // A finding: its own group (moved by the story) and materials (lit by it).
      const item = new THREE.Group();
      const own = roleMaterials();
      for (const role of ROLES) if (built.parts[role]) item.add(new THREE.Mesh(track(built.parts[role]!), own[role]));
      group.add(item);
      const bracket = new THREE.LineSegments(bracketGeometry, spec.deferred ? riskMaterial : bracketMaterial);
      bracket.position.copy(extent.centre);
      group.add(bracket);
      faults.push({ spec, group: item, materials: own, order: faults.length, bracket, base: extent.size.addScalar(.16) });
    }
    for (const role of ROLES) {
      const list = lists[role];
      if (!list) continue;
      const merged = track(mergeGeometries(list, false)!);
      for (const geometry of list) geometry.dispose();
      group.add(new THREE.Mesh(merged, materials[role]));
    }
    const slab = new THREE.Mesh(slabGeometry, slabMaterial);
    slab.renderOrder = -1;
    group.add(slab);
    // The panel's slot in the stack. Conduits and the signal's route run through the slots, so the
    // stack's columns stay continuous while a panel is out for inspection.
    const home = new THREE.Object3D();
    root.add(group, home);
    inventory.layers.push({ id: LAYERS[index].id, findings: faults.length, components });
    return { group, home, materials, faults };
  });
  for (const role of ROLES) plate[role]?.dispose();

  // The assembled product is a view of the same application's UI. It unfolds ahead of the
  // compact stack, leaving the centre conduit and floor outlet clear.
  const application = new THREE.Group();
  application.visible = false;
  const applicationMaterials = roleMaterials();
  const applicationParts = buildApplication();
  for (const role of ROLES) {
    const geometry = applicationParts[role];
    if (geometry) application.add(new THREE.Mesh(track(geometry), applicationMaterials[role]));
  }
  root.add(application);


  const conduitGeometry = track(new THREE.CylinderGeometry(.028, .028, 1, 10));
  const conduitMaterial = track(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const conduits = new THREE.InstancedMesh(conduitGeometry, conduitMaterial, CONDUITS.length);
  conduits.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  conduits.frustumCulled = false;
  root.add(conduits);

  // The homepage signal. It runs along the model's own conduit columns, so it is occluded by the
  // slabs it passes behind and follows every layer as it separates, misaligns and reassembles.
  // Screen-space fat lines keep the same apparent thickness as the page's line (2px core, soft halo).
  // Buffers are allocated once and rewritten in place; three draw calls for the whole walkthrough.
  const route = Array.from({ length: SIGNAL_ROUTE_END + 1 }, () => new THREE.Vector3());
  const routeLength = new Float32Array(SIGNAL_ROUTE_END + 1);
  const head = new THREE.Vector3();
  const signalGeometry = track(new LineGeometry());
  signalGeometry.setPositions(new Float32Array(SIGNAL_ROUTE_END * 6));
  const signalHaloGeometry = track(new LineGeometry());
  signalHaloGeometry.setPositions(new Float32Array(SIGNAL_ROUTE_END * 6));
  const signalCore = track(new LineMaterial({ color: 0xffc47e, linewidth: SIGNAL_STROKE.core, transparent: true, depthWrite: false, toneMapped: false }));
  const signalHalo = track(new LineMaterial({ color: 0xff9a50, linewidth: SIGNAL_STROKE.halo, transparent: true, opacity: .2, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  const signalLine = new Line2(signalGeometry, signalCore);
  const signalGlow = new Line2(signalHaloGeometry, signalHalo);
  signalLine.frustumCulled = signalGlow.frustumCulled = false;
  signalLine.renderOrder = signalGlow.renderOrder = 2;
  const emitterMaterial = track(new THREE.SpriteMaterial({
    map: track(gradientTexture([[0, "rgba(255,244,222,1)"], [.16, "rgba(255,214,150,.9)"], [.42, "rgba(255,160,80,.28)"], [1, "rgba(255,140,60,0)"]], 128)),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  const emitter = new THREE.Sprite(emitterMaterial);
  emitter.scale.setScalar(.42);
  emitter.renderOrder = 3;
  scene.add(signalGlow, signalLine, emitter);
  const segmentBuffers = [signalGeometry, signalHaloGeometry].map(geometry => geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute);
  const BROKEN_GAP_A = 3;

  // Scanner: a world-fixed sheet the system rotates through.
  const scanMaterial = track(new THREE.MeshBasicMaterial({
    color: 0xffffff, alphaMap: track(scanTexture()), transparent: true, opacity: 0,
    depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  const scan = new THREE.Mesh(track(new THREE.PlaneGeometry(4.3, 3)), scanMaterial);
  scan.rotation.x = -Math.PI / 2;
  scan.visible = false;
  scene.add(scan);

  performance.mark("core:scene");
  await yieldToMain();
  let width = 1;
  let height = 1;
  let layout: Layout = "wide";
  let ports = { entry: { x: .65, y: .08 }, exit: { x: .8, y: .77 } };
  const projected = new THREE.Vector3();
  const corner = new THREE.Vector3();
  const signalColor = new THREE.Color();
  const presence = new Float32Array(LAYERS.length);

  /** Place the stack and every panel for a state: root yaw and offset, each slot, each panel's pose. */
  function pose(state: CoreState, pointerX: number) {
    root.rotation.y = state.yaw + pointerX * .055;
    rootOffset(state, root.position);
    layers.forEach((layer, i) => {
      homePose(i, state, homeScratch);
      layer.home.position.copy(homeScratch.position);
      layer.home.quaternion.copy(homeScratch.quaternion);
      panelPose(i, state, root.rotation.y, homeScratch, layer.group);
    });
  }

  /** Route points in world space for the current layer transforms (see SIGNAL_PHASES). */
  function buildRoute(reachA: number) {
    const top = SLAB.h / 2 + .012, bottom = -SLAB.h / 2 - .012;
    // The signal enters on the Interface panel itself (wherever it is) and otherwise runs through the slots.
    const at = (layer: number, x: number, y: number, z: number, out: THREE.Vector3) => out.set(x, y, z).applyMatrix4((layer === 0 ? layers[0].group : layers[layer].home).matrixWorld);
    const [ax, az] = COLUMN_A, [bx, bz] = COLUMN_B;
    at(0, 0, top, 0, route[1]);
    route[0].copy(route[1]).setY(route[1].y + SIGNAL_ENTRY_RISE);
    at(0, ax, top, az, route[2]);
    for (let layer = 0; layer < BROKEN_GAP_A + 1; layer++) {
      at(layer, ax, bottom, az, route[3 + layer * 2]);
      if (layer < BROKEN_GAP_A) at(layer + 1, ax, top, az, route[4 + layer * 2]);
    }
    // 10: the end of the column-A conduit under Data. It dangles until the repair reconnects it, and the
    // signal waits there: the assessment's finding, then rides the conduit down as it is restored.
    at(BROKEN_GAP_A + 1, ax, top, az, route[11]);
    route[10].lerpVectors(route[9], route[11], reachA);
    at(4, ax, bottom, az, route[12]);
    route[13].set(route[12].x, FLOOR_Y + .03, route[12].z);
    at(4, bx, bottom, bz, route[15]);
    route[14].set(route[15].x, FLOOR_Y + .03, route[15].z);
    for (let layer = 4; layer >= 0; layer--) {
      at(layer, bx, top, bz, route[16 + (4 - layer) * 2]);
      if (layer > 0) at(layer - 1, bx, bottom, bz, route[17 + (4 - layer) * 2]);
    }
    at(0, 0, top, 0, route[25]);
    route[26].set(0, FLOOR_Y + .03, 0);
    route[27].set(...SIGNAL_OUTPUT);
  }

  /** Head position for chapter position f; returns the route cursor and writes the drawn segments. */
  function placeSignal(f: number) {
    const { phase, u } = signalPhase(f, story);
    const [first, last] = phases[phase];
    let total = 0;
    routeLength[first] = 0;
    for (let i = first + 1; i <= last; i++) { total += route[i].distanceTo(route[i - 1]); routeLength[i] = total; }
    const target = u * total;
    let k = first;
    while (k < last - 1 && routeLength[k + 1] < target) k++;
    const span = routeLength[k + 1] - routeLength[k];
    const fraction = span > 1e-6 ? Math.min(1, Math.max(0, (target - routeLength[k]) / span)) : 1;
    const cursor = u >= 1 ? last : k + fraction;
    head.lerpVectors(route[k], route[k + 1], u >= 1 ? 1 : fraction);
    const whole = Math.floor(cursor);
    const count = Math.ceil(cursor);
    for (const attribute of segmentBuffers) {
      const array = attribute.data.array as Float32Array;
      for (let s = 0; s < count; s++) {
        const from = route[s], to = s < whole ? route[s + 1] : head;
        const o = s * 6;
        array[o] = from.x; array[o + 1] = from.y; array[o + 2] = from.z;
        array[o + 3] = to.x; array[o + 4] = to.y; array[o + 5] = to.z;
      }
      attribute.data.needsUpdate = true;
    }
    signalGeometry.instanceCount = signalHaloGeometry.instanceCount = count;
    signalLine.visible = signalGlow.visible = count > 0;
    return cursor;
  }

  function toScreen(point: THREE.Vector3): ScreenPoint {
    projected.copy(point).project(camera);
    return { x: (projected.x + 1) / 2 * width, y: (1 - projected.y) / 2 * height };
  }

  let chapter = 0;

  function update(f: number, pointerX = 0, pointerY = 0, signalF = f): CoreFrame {
    chapter = f;
    const state = coreState(f, story);
    const cooling = story === "inspect" ? seg(f, 3.58, 4.1) * (1 - seg(f, 4.3, 4.85)) : seg(f, 3.4, 3.94) * (1 - seg(f, 4.2, 4.8));
    const spacing = stackSpacing(state);
    pose(state, pointerX);
    let lead = 0;
    for (const weight of state.focus) lead = Math.max(lead, weight);
    const reveal = seg(state.release, .30, .98);
    application.visible = reveal > .001;
    application.position.set(0, .86 + reveal * .83, .73 + reveal * .47);
    application.rotation.x = .16 + reveal * 1.02;
    application.scale.setScalar(.72 + reveal * .28);
    applicationMaterials.glass.emissiveIntensity = GLASS_GLOW * reveal;

    layers.forEach((layer, i) => {
      const focus = state.focus[i];

      const revealed = state.revealed[i];
      const verified = state.verified[i];
      // Verification flash: brief warm ivory pulse while the scan crosses this layer.
      const flash = Math.max(0, 1 - Math.abs(state.scanVerify - (LAYERS.length - .5 - i) / LAYERS.length) * 5) * (state.scanVerify > 0 && state.scanVerify < 1 ? 1 : 0);
      // The inspected panel receives the light; the stack behind it stays legible but recedes.
      const lit = .76 + focus * .3 - (lead - focus) * .2 + state.release * .14;
      const verifiedGlow = flash * .45 + verified * (1 - state.release) * .05;
      const { materials } = layer;
      materials.body.color.copy(BODY).multiplyScalar(lit);
      materials.body.emissive.copy(VERIFIED).multiplyScalar(verifiedGlow);
      materials.glass.emissiveIntensity = GLASS_GLOW * lit;
      // Status lights: idle, warm ivory once verified, amber at handover.
      materials.led.color.copy(LED_IDLE).lerp(VERIFIED, Math.max(verified * (1 - state.release), flash)).lerp(AMBER, state.release * .8).multiplyScalar(lit);

      for (const fault of layer.faults) {
        const { spec, group, materials: own } = fault;
        const repairT = spec.deferred ? 0 : seg(state.repair, fault.order * .12, .64 + fault.order * .09);
        let x = spec.x, y = SLAB.h / 2, z = spec.z, rotY = spec.rot ?? 0, s = 1;
        if (spec.misplaced) {
          // Knocked out of place in the opening state; the repair seats it back.
          const [mx, my, mz, mr] = spec.misplaced;
          const k = 1 - repairT;
          x += mx * k; y += my * k; z += mz * k; rotY += mr * k;
        }
        if (spec.missing) {
          // Absent until the repair: it appears above its socket and is lowered into it.
          s = seg(repairT, 0, .25);
          y += (1 - seg(repairT, .15, .9)) * .42;
        } else {
          // Inspection: once the scan finds it, the assembly lifts slightly off its seat until repaired.
          y += .035 * revealed * (1 - repairT);
        }
        group.position.set(x, y, z);
        group.rotation.y = rotY;
        group.scale.setScalar(Math.max(s, 1e-4));
        group.visible = s > .001;

        // Faults run hot (copper) once revealed, cool to ivory when repaired, warm ivory when verified.
        const hot = revealed * (1 - repairT);
        own.body.color.copy(BODY).lerp(FAULT_BASE, hot);
        own.body.emissive.setRGB(0, 0, 0);
        if (spec.deferred) {
          // Logged risk: hot while found, then a steady low amber from scope through handover.
          own.body.emissive.add(tint.copy(COPPER).multiplyScalar(revealed * (1 - state.scope) * .55));
          own.body.emissive.add(tint.copy(AMBER).multiplyScalar(state.scope * .14));
        } else {
          own.body.emissive.add(tint.copy(COPPER).multiplyScalar(hot * .55));
          // Repaired: a faint ivory trace only, so it reads as resolved rather than lit.
          own.body.emissive.add(tint.copy(IVORY).multiplyScalar(.05 * repairT * (1 - verified)));
        }
        own.body.emissive.add(tint.copy(VERIFIED).multiplyScalar(verifiedGlow));
        // Its contacts carry the fault: copper brightens while it is open.
        own.copper.color.copy(COPPER_TONE).multiplyScalar(1 + hot * .9);
        const finding = spec.deferred ? revealed : hot;
        own.led.color.copy(LED_IDLE).lerp(LED_FINDING, finding).lerp(IVORY, spec.deferred ? 0 : repairT * (1 - verified) * .6)
          .lerp(VERIFIED, spec.deferred ? 0 : Math.max(verified * (1 - state.release), flash)).lerp(AMBER, state.release * (spec.deferred ? .3 : .8));
      }
    });
    // Scope brackets close in around each finding, then fade once repair begins.
    bracketMaterial.opacity = state.scope * (1 - state.repair) * .95;
    const bracketScale = 1 + (1 - state.scope) * .35;
    // The logged risk keeps its bracket, quieter, all the way to handover.
    riskMaterial.opacity = state.scope * (.85 - .35 * state.repair);
    for (const layer of layers) for (const { bracket, base, spec } of layer.faults) {
      bracket.scale.copy(base).multiplyScalar(spec.deferred ? 1 + (1 - state.scope) * .35 : bracketScale);
      bracket.visible = (spec.deferred ? riskMaterial : bracketMaterial).opacity > .01;
    }

    // Conduits follow the layers they connect; broken ones dangle until repaired.
    root.updateMatrixWorld(true);
    const reachA = .32 + .68 * seg(state.repair, .1, .8);
    buildRoute(reachA);
    const cursor = placeSignal(signalF);
    const signalActive = cursor > 0 && cursor < SIGNAL_ROUTE_END;
    signalColor.copy(AMBER).lerp(IVORY, .35).lerp(VERIFIED, cooling * .35);
    signalCore.color.copy(signalColor);
    signalHalo.color.copy(AMBER).lerp(VERIFIED, cooling * .35);
    emitter.visible = signalActive;
    emitter.position.copy(head);
    emitterMaterial.color.copy(signalColor);
    // Layers light up their outline as the signal passes through them.
    const base = root.position.y;
    const inStack = signalActive && Math.hypot(head.x, head.z - root.position.z) < 2.6 && head.y > base + layerY(LAYERS.length - 1, spacing) - .5 && head.y < base + layerY(0, spacing) + .5;
    let signalLayer = -1, strongest = .5;
    layers.forEach((layer, i) => {
      presence[i] = inStack ? Math.max(0, 1 - Math.abs(head.y - base - layerY(i, spacing)) / (spacing * .6)) : 0;
      if (presence[i] > strongest) { strongest = presence[i]; signalLayer = i; }
      // Once the signal has reached a panel (its column-A route point), that panel's traces carry it,
      // most visibly while the panel is out for inspection.
      const reached = Math.min(1, Math.max(0, (cursor - (2 * i + 1)) / 2));
      layer.materials.copper.color.copy(COPPER_TONE).lerp(signalColor, Math.max(presence[i] * .62, reached * (.22 + .4 * state.focus[i])))
        .multiplyScalar(.68 + state.focus[i] * .28 + state.verified[i] * .14 + state.release * .16);
    });
    // Route index range carried by each conduit, so a conduit glows once the signal has passed along it.
    const conduitRoute = (gap: number, columnA: boolean) => columnA ? 3 + gap * 2 : 22 - gap * 2;
    CONDUITS.forEach(([gap, cx, cz, broken], i) => {
      const a = va.set(cx, -SLAB.h / 2, cz).applyMatrix4(layers[gap].home.matrix);
      const b = vb.set(cx, SLAB.h / 2, cz).applyMatrix4(layers[gap + 1].home.matrix);
      const reach = broken ? .32 + .68 * seg(state.repair, .1, .8) : 1;
      b.lerpVectors(a, b, reach);
      pos.copy(a).lerp(b, .5);
      const dir = b.sub(a);
      const length = Math.max(dir.length(), .0001);
      quat.setFromUnitVectors(up, dir.normalize());
      conduits.setMatrixAt(i, matrix.compose(pos, quat, scale.set(1, length, 1)));
      const energy = broken ? seg(state.repair, .5, 1) : 1;
      color.setRGB(.42, .24, .18).lerp(AMBER, .25 * energy + .6 * state.release);
      if (broken) color.lerp(COPPER, state.revealed[gap] * (1 - energy) * .8);
      const carried = Math.min(1, Math.max(0, cursor - conduitRoute(gap, cx < 0)));
      color.lerp(signalColor, carried * .75);
      conduits.setColorAt(i, color);
    });
    conduits.instanceMatrix.needsUpdate = true;
    if (conduits.instanceColor) conduits.instanceColor.needsUpdate = true;

    // Scanner sheet: amber top-to-bottom while assessing, warm ivory bottom-to-top while verifying.
    const top = base + layerY(0, spacing) + .55;
    const bottom = base + layerY(LAYERS.length - 1, spacing) - .35;
    scan.position.z = root.position.z;
    const assessing = state.scanAssess > 0 && state.scanAssess < 1;
    const verifying = state.scanVerify > 0 && state.scanVerify < 1;
    scan.visible = assessing || verifying;
    if (assessing) {
      scan.position.y = top + (bottom - top) * state.scanAssess;
      scanMaterial.color.setRGB(1, .62, .3);
      scanMaterial.opacity = Math.sin(Math.PI * state.scanAssess) * .6;
    } else if (verifying) {
      scan.position.y = bottom + (top - bottom) * state.scanVerify;
      scanMaterial.color.copy(VERIFIED);
      scanMaterial.opacity = Math.sin(Math.PI * state.scanVerify) * .6;
    }
    groundUniforms.uPool.value = .55 + .45 * state.release;
    // Light follows the story: the rim cools to warm ivory while verifying, the key warms at handover.
    const verifyLight = cooling;
    groundUniforms.uVerify.value = verifyLight * .6;
    rim.intensity = 2.1 + .9 * verifyLight;
    key.intensity = 1.9 + .45 * state.release;
    // On narrow screens the ring sits behind the chapter copy, so it stays a faint trace.
    ringMaterial.opacity = state.release * (layout === "narrow" ? .3 : .85);
    ring.visible = state.release > .01;

    frameCoreCamera(camera, state, layout, pointerY);
    camera.updateMatrixWorld();
    renderer.render(scene, camera);

    // Label anchors: the right-most projected corner of each layer, at the layer's centre height.
    const anchors = layers.map(layer => {
      let maxX = -Infinity;
      for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        corner.set(cx * SLAB.w / 2, 0, cz * SLAB.d / 2).applyMatrix4(layer.group.matrixWorld).project(camera);
        maxX = Math.max(maxX, corner.x);
      }
      projected.set(0, 0, 0).applyMatrix4(layer.group.matrixWorld).project(camera);
      return { x: (maxX + 1) / 2 * width, y: (1 - projected.y) / 2 * height, visible: projected.z < 1 };
    });
    return {
      state,
      anchors,
      signal: { progress: cursor / SIGNAL_ROUTE_END, cursor, layer: signalLayer, cooling, entry: toScreen(route[0]), exit: toScreen(route[SIGNAL_ROUTE_END]) },
    };
  }

  function resize(w: number, h: number, nextLayout: Layout) {
    width = Math.max(1, w);
    height = Math.max(1, h);
    layout = nextLayout;
    renderer.setSize(width, height, false);
    for (const material of [signalCore, signalHalo]) material.resolution.set(width, height);
    setCoreViewport(camera, width, height, layout);
    // Ports in the framings where the page line meets them: the opening view and the handover view.
    const opening = coreState(0, story);
    pose(opening, 0);
    root.updateMatrixWorld(true);
    buildRoute(.32);
    frameCoreCamera(camera, opening, layout, 0);
    camera.updateMatrixWorld();
    const entry = projectFraction(camera, [route[0].x, route[0].y, route[0].z]);
    frameCoreCamera(camera, coreState(5, story), layout, 0);
    camera.updateMatrixWorld();
    ports = { entry, exit: projectFraction(camera, SIGNAL_OUTPUT) };
  }

  // Read-only instrumentation for structured tests: what the last frame cost and what is resident.
  Object.defineProperty(canvas, "coreStats", {
    configurable: true,
    value: () => ({
      chapter,
      story,
      panelFocus: coreState(chapter, story).focus,
      application: application.visible,
      pixelRatio,
      materials: new Set(disposables.filter(item => item instanceof THREE.Material)).size,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs?.length ?? 0,
    }),
  });

  Object.defineProperty(canvas, "coreModel", { configurable: true, value: () => inventory });
  // Each panel in the last frame: inspection weight, projected extent of its plate (CSS px), how directly
  // its surface faces the camera (1 = head-on), and its world-space bounds for overlap checks. Test-only.
  Object.defineProperty(canvas, "corePanels", {
    configurable: true,
    value: () => {
      const state = coreState(chapter, story);
      return layers.map((layer, i) => {
        let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
        for (const [x, y, z] of [[-1, 1, -1], [1, 1, -1], [-1, 1, 1], [1, 1, 1], [-1, -1, -1], [1, -1, -1], [-1, -1, 1], [1, -1, 1]]) {
          const p = toScreen(corner.set(x * SLAB.w / 2, y * SLAB.h / 2, z * SLAB.d / 2).applyMatrix4(layer.group.matrixWorld));
          left = Math.min(left, p.x); right = Math.max(right, p.x); top = Math.min(top, p.y); bottom = Math.max(bottom, p.y);
        }
        const centre = new THREE.Vector3().setFromMatrixPosition(layer.group.matrixWorld);
        const normal = new THREE.Vector3(0, 1, 0).transformDirection(layer.group.matrixWorld);
        const facing = normal.dot(camera.position.clone().sub(centre).normalize());
        const box = new THREE.Box3().setFromObject(layer.group);
        return {
          id: LAYERS[i].id, focus: state.focus[i], facing,
          screen: { left, right, top, bottom }, width, height,
          box: { min: box.min.toArray(), max: box.max.toArray() },
          status: layerStatus(state, i),
        };
      });
    },
  });
  // The projected extent of the stack in the last frame (CSS pixels relative to the canvas). Test-only.
  Object.defineProperty(canvas, "coreBounds", {
    configurable: true,
    value: () => {
      // Every visible vertex, projected: the silhouette, not a bounding box. `plates` is the bare slabs alone.
      const extent = (only?: THREE.BufferGeometry) => {
        let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
        root.traverseVisible(object => {
          if (!(object instanceof THREE.Mesh) || (only && object.geometry !== only)) return;
          const position = object.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < position.count; i++) {
            const p = toScreen(corner.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld));
            left = Math.min(left, p.x); right = Math.max(right, p.x); top = Math.min(top, p.y); bottom = Math.max(bottom, p.y);
          }
        });
        return { left, right, top, bottom };
      };
      const ringBounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
      for (let i = 0; i < 64; i++) {
        const angle = i / 64 * Math.PI * 2;
        const p = toScreen(corner.set(Math.cos(angle) * RELEASE_RING_RADIUS, FLOOR_Y + .02, Math.sin(angle) * RELEASE_RING_RADIUS));
        ringBounds.left = Math.min(ringBounds.left, p.x);
        ringBounds.right = Math.max(ringBounds.right, p.x);
        ringBounds.top = Math.min(ringBounds.top, p.y);
        ringBounds.bottom = Math.max(ringBounds.bottom, p.y);
      }
      return { ...extent(), plates: extent(slabGeometry), ring: ringBounds, width, height };
    },
  });

  // Compile shaders without blocking where KHR_parallel_shader_compile is available.
  scan.visible = true;
  await renderer.compileAsync(scene, camera);
  scan.visible = false;
  performance.mark("core:compiled");

  return {
    update,
    resize,
    get signalPorts() { return ports; },
    get pixelRatio() { return pixelRatio; },
    setPixelRatio(ratio: number) {
      pixelRatio = ratio;
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    },
    dispose() {
      delete (canvas as HTMLCanvasElement & { coreStats?: unknown }).coreStats;
      delete (canvas as HTMLCanvasElement & { coreModel?: unknown }).coreModel;
      delete (canvas as HTMLCanvasElement & { corePanels?: unknown }).corePanels;
      delete (canvas as HTMLCanvasElement & { coreBounds?: unknown }).coreBounds;
      for (const item of disposables) item.dispose();
      conduits.dispose();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
