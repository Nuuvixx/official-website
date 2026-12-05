// Procedural "System Core" scene. Loaded on demand by SystemCore; never part of the initial bundle.
// Renders only when asked (update()), owns no animation loop, and releases every GPU resource in dispose().
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { coreState, LAYERS, seg, type CoreState } from "./core-timeline";
import { CORE_FOV, FLOOR_Y, RELEASE_RING_RADIUS, SIGNAL_OUTPUT, frameCoreCamera, projectSignalOutput, setCoreViewport, type Layout } from "./core-camera";

type Module = {
  x: number; z: number; sx: number; sy: number; sz: number;
  fault?: boolean; missing?: boolean;
  /** A finding logged as a known risk instead of fixed in this scope; it stays visible through handover. */
  deferred?: boolean; misplaced?: [dx: number, dy: number, dz: number, ry: number];
};

const SLAB = { w: 3.6, h: .2, d: 2.4 };
// Assembled gap (.44) clears the tallest module (.42), so nothing passes through the slab above.
const SPACING_ASSEMBLED = .64;
const SPACING_EXPLODED = .98;

// Illustrative architecture. Faults are intentionally few and ordinary: a misplaced screen,
// a missing integration, a failing service, a data job and a broken delivery path.
const MODULES: { shape: "box" | "cylinder"; items: Module[] }[] = [
  { shape: "box", items: [ // interface: screens and navigation strips
    ...[-1.2, -.4, .4, 1.2].map((x, i): Module => ({ x, z: -.18, sx: .62, sy: .05, sz: .95, ...(i === 2 ? { fault: true, misplaced: [.15, .32, 1.45, .55] } : {}) })),
    ...[-1.2, -.4, .4, 1.2].map((x): Module => ({ x, z: .78, sx: .62, sy: .03, sz: .2 })),
  ] },
  { shape: "box", items: [ // integrations: services
    { x: -1.1, z: -.5, sx: .5, sy: .36, sz: .5 }, { x: 0, z: -.5, sx: .5, sy: .36, sz: .5, fault: true }, { x: 1.1, z: -.5, sx: .5, sy: .36, sz: .5 },
    { x: -1.1, z: .5, sx: .5, sy: .36, sz: .5 }, { x: 0, z: .5, sx: .5, sy: .36, sz: .5 }, { x: 1.1, z: .5, sx: .5, sy: .36, sz: .5, fault: true, missing: true },
  ] },
  { shape: "box", items: [ // access: a closed boundary with two policy blocks, reviewed without findings
    { x: 0, z: -.95, sx: 3, sy: .12, sz: .07 }, { x: 0, z: .95, sx: 3, sy: .12, sz: .07 },
    { x: -1.5, z: 0, sx: .07, sy: .12, sz: 1.9 }, { x: 1.5, z: 0, sx: .07, sy: .12, sz: 1.9 },
    { x: -.5, z: 0, sx: .34, sy: .2, sz: .34 }, { x: .5, z: 0, sx: .34, sy: .2, sz: .34 },
  ] },
  { shape: "cylinder", items: [-1.15, -.38, .38, 1.15].map((x, i): Module => ({ x, z: 0, sx: .5, sy: .42, sz: .5, ...(i === 2 ? { fault: true, deferred: true } : {}) })) },
  { shape: "box", items: [ // delivery: pipelines with a missing bridge
    { x: 0, z: -.6, sx: 3.1, sy: .06, sz: .1 }, { x: 0, z: .6, sx: 3.1, sy: .06, sz: .1 },
    { x: -1.05, z: 0, sx: 1.0, sy: .06, sz: .1 }, { x: 1.05, z: 0, sx: 1.0, sy: .06, sz: .1 },
    { x: 0, z: 0, sx: 1.1, sy: .06, sz: .1, fault: true, missing: true },
    { x: -.8, z: -.6, sx: .36, sy: .14, sz: .24 }, { x: .4, z: 0, sx: .36, sy: .14, sz: .24 }, { x: 1, z: .6, sx: .36, sy: .14, sz: .24 },
  ] },
];

// Slight misalignment of each layer in the fragmented opening state: [dx, dz, rotY, rotZ].
const MISALIGN: [number, number, number, number][] = [[.42, .05, .13, .025], [-.55, .28, -.09, -.03], [.18, -.32, .05, .015], [-.3, .12, .11, -.02], [.46, .22, -.07, .02]];
// Vertical conduits between neighbouring layers: [gap, x, z, broken].
const CONDUITS: [number, number, number, boolean][] = [
  [0, -1.55, 1.02, false], [0, 1.55, -1.02, true], [1, -1.55, 1.02, false], [1, 1.55, -1.02, false],
  [2, -1.55, 1.02, false], [2, 1.55, -1.02, false], [3, -1.55, 1.02, true], [3, 1.55, -1.02, false],
];

const COPPER = new THREE.Color(1, .27, .06);
const IVORY = new THREE.Color(1, .8, .55);
const LAVENDER = new THREE.Color(.7, .6, .95);
const AMBER = new THREE.Color(1, .66, .32);
const MODULE_BASE = new THREE.Color("#6d676d");
const FAULT_BASE = new THREE.Color("#5a2312");
const EDGE_BASE = new THREE.Color("#c77a5c");
const EDGE_VERIFIED = new THREE.Color("#c9b6f0");
const EDGE_RELEASE = new THREE.Color("#ffc890");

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

/** Adds a per-instance emissive term (aGlow) to a standard material. */
function glowMaterial(params: THREE.MeshStandardMaterialParameters) {
  const material = new THREE.MeshStandardMaterial(params);
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 aGlow;\nvarying vec3 vGlow;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = aGlow;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vGlow;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;");
  };
  return material;
}

export interface CoreFrame {
  state: CoreState;
  signal: { progress: number; layer: number; cooling: number };
  /** Per layer, in CSS pixels relative to the canvas: label anchor point (right edge, centre height). */
  anchors: { x: number; y: number; visible: boolean }[];
}

export interface CoreEngine {
  update(f: number, pointerX?: number, pointerY?: number): CoreFrame;
  resize(width: number, height: number, layout: Layout): void;
  setPixelRatio(ratio: number): void;
  readonly signalOutputX: number;
  readonly pixelRatio: number;
  dispose(): void;
}

/** Yield to the main thread between setup steps so no single task blocks input. */
const yieldToMain = () => new Promise<void>(resolve => setTimeout(resolve, 0));

export async function createCoreEngine(canvas: HTMLCanvasElement, options: { pixelRatio: number; antialias: boolean }): Promise<CoreEngine> {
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
  scene.add(new THREE.HemisphereLight(0xeee8e6, 0x221e2a, 1.7));
  const key = new THREE.DirectionalLight(0xffcfa6, 1.9);
  key.position.set(5, 6, 4);
  const rim = new THREE.DirectionalLight(0xb9a4e6, 2.1);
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
        vec3 lineColor = mix(vec3(0.62, 0.45, 0.38), vec3(0.74, 0.66, 0.92), uVerify);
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

  // The system: five layers inside a yawing root.
  const root = new THREE.Group();
  scene.add(root);
  const slabGeometry = track(new RoundedBoxGeometry(SLAB.w, SLAB.h, SLAB.d, 3, .06));
  const slabMaterial = track(new THREE.MeshStandardMaterial({ color: 0x26242b, metalness: .35, roughness: .5 }));
  const edgeGeometry = track(new THREE.EdgesGeometry(new THREE.BoxGeometry(SLAB.w + .012, SLAB.h + .012, SLAB.d + .012)));
  const boxGeometry = track(new RoundedBoxGeometry(1, 1, 1, 2, .07));
  const cylinderGeometry = track(new THREE.CylinderGeometry(.5, .5, 1, 28));
  const bracketGeometry = track(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)));
  const bracketMaterial = track(new THREE.LineBasicMaterial({ color: 0xffb46e, transparent: true, opacity: 0 }));
  const riskMaterial = track(new THREE.LineBasicMaterial({ color: 0xd99a6c, transparent: true, opacity: 0 }));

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

  const layers = MODULES.map(({ shape, items }) => {
    const group = new THREE.Group();
    const slab = new THREE.Mesh(slabGeometry, slabMaterial);
    const edgeMaterial = track(new THREE.LineBasicMaterial({ color: EDGE_BASE, transparent: true, opacity: .55 }));
    const edges = new THREE.LineSegments(edgeGeometry, edgeMaterial);
    const geometry = track((shape === "box" ? boxGeometry : cylinderGeometry).clone());
    const glow = new THREE.InstancedBufferAttribute(new Float32Array(items.length * 3), 3);
    glow.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute("aGlow", glow);
    const material = track(glowMaterial({ color: 0xffffff, metalness: .38, roughness: .4 }));
    const mesh = new THREE.InstancedMesh(geometry, material, items.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    const brackets = items.filter(item => item.fault).map(item => {
      const line = new THREE.LineSegments(bracketGeometry, item.deferred ? riskMaterial : bracketMaterial);
      line.position.set(item.x, SLAB.h / 2 + item.sy / 2, item.z);
      group.add(line);
      return { line, deferred: Boolean(item.deferred), base: new THREE.Vector3(item.sx + .16, item.sy + .16, item.sz + .16) };
    });
    group.add(slab, edges, mesh);
    root.add(group);
    return { group, items, mesh, glow, edgeMaterial, brackets };
  });

  const conduitGeometry = track(new THREE.CylinderGeometry(.028, .028, 1, 10));
  const conduitMaterial = track(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const conduits = new THREE.InstancedMesh(conduitGeometry, conduitMaterial, CONDUITS.length);
  conduits.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  conduits.frustumCulled = false;
  root.add(conduits);

  // The travelling light follows ports on the real moving layers. Two inexpensive draw calls
  // reuse the same short trail and emitter for the entire scroll-through.
  const signalPoints = Array.from({ length: 14 }, () => new THREE.Vector3());
  const signalLayers = [-1, -1, 4, 3, 2, 1, 0, 0, 1, 2, 3, 4, -1, -1];
  const trailGeometry = track(new THREE.BufferGeometry());
  const trailPosition = new THREE.BufferAttribute(new Float32Array(9), 3).setUsage(THREE.DynamicDrawUsage);
  trailGeometry.setAttribute("position", trailPosition);
  const trailMaterial = track(new THREE.LineBasicMaterial({ color: 0xffaf6b, transparent: true, opacity: .66, depthWrite: false, toneMapped: false }));
  const trail = new THREE.Line(trailGeometry, trailMaterial);
  trail.frustumCulled = false;
  const emitterMaterial = track(new THREE.MeshBasicMaterial({ color: 0xffd49a, toneMapped: false }));
  const emitter = new THREE.Mesh(track(new THREE.SphereGeometry(.055, 10, 8)), emitterMaterial);
  scene.add(trail, emitter);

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
  let outputX = .65;
  const projected = new THREE.Vector3();
  const corner = new THREE.Vector3();

  function layerY(index: number, spacing: number) { return (LAYERS.length - 1) / 2 * spacing - index * spacing; }

  function update(f: number, pointerX = 0, pointerY = 0): CoreFrame {
    const state = coreState(f);
    const cursor = seg(f, 0, 1.65) * 5 + seg(f, 2.1, 2.95) * 4 + seg(f, 2.95, 4.05) * 2 + seg(f, 4.05, 5) * 2;
    const at = Math.min(12, Math.floor(cursor));
    const blend = cursor - at;
    const cooling = seg(f, 3.05, 3.6) * (1 - seg(f, 4.2, 4.8));
    const signalLayer = signalLayers[Math.round(cursor)];
    const spacing = SPACING_ASSEMBLED + (SPACING_EXPLODED - SPACING_ASSEMBLED) * state.explode;
    root.rotation.y = state.yaw + pointerX * .08;

    layers.forEach((layer, i) => {
      const [dx, dz, ry, rz] = MISALIGN[i];
      const m = state.misalign;
      layer.group.position.set(dx * m, layerY(i, spacing), dz * m);
      layer.group.rotation.set(0, ry * m, rz * m);

      const revealed = state.revealed[i];
      const verified = state.verified[i];
      // Verification flash: brief lavender pulse while the scan crosses this layer.
      const flash = Math.max(0, 1 - Math.abs(state.scanVerify - (LAYERS.length - .5 - i) / LAYERS.length) * 5) * (state.scanVerify > 0 && state.scanVerify < 1 ? 1 : 0);
      let faultIndex = 0;
      layer.items.forEach((item, j) => {
        const repairT = item.deferred ? 0 : item.fault ? seg(state.repair, faultIndex * .12, .64 + faultIndex * .09) : 1;
        if (item.fault) faultIndex++;
        let x = item.x, y = SLAB.h / 2 + item.sy / 2, z = item.z, rotY = 0;
        let s = 1;
        if (item.misplaced) {
          const [mx, my, mz, mr] = item.misplaced;
          const k = 1 - repairT;
          x += mx * k; y += my * k; z += mz * k; rotY = mr * k;
        }
        if (item.missing) s = repairT;
        pos.set(x, y, z);
        quat.setFromEuler(euler.set(0, rotY, 0));
        scale.set(item.sx * Math.max(s, .0001), item.sy * Math.max(s, .0001), item.sz * Math.max(s, .0001));
        layer.mesh.setMatrixAt(j, matrix.compose(pos, quat, scale));

        // Diffuse: dim everything that is out of scope while the scope chapter is active.
        const dim = item.fault ? 0 : state.scope * (1 - state.repair) * .6;
        color.copy(MODULE_BASE).multiplyScalar(1 - dim);
        if (item.fault) color.lerp(FAULT_BASE, revealed * (1 - repairT));
        layer.mesh.setColorAt(j, color);

        // Emissive: faults glow copper once revealed, cool to ivory when repaired, lavender when verified.
        color.setRGB(0, 0, 0);
        if (item.deferred) {
          // Logged risk: hot while found, then a steady low amber from scope through handover.
          color.add(tint.copy(COPPER).multiplyScalar(revealed * (1 - state.scope) * .8));
          color.add(tint.copy(AMBER).multiplyScalar(state.scope * .2));
        } else if (item.fault) {
          const hot = revealed * (1 - repairT);
          color.add(tint.copy(COPPER).multiplyScalar(hot * .8));
          // Repaired: a faint ivory trace only, so it reads as resolved rather than lit.
          color.add(tint.copy(IVORY).multiplyScalar(.05 * repairT * (1 - verified)));
        }
        color.add(tint.copy(LAVENDER).multiplyScalar(flash * .45 + verified * (1 - state.release) * .05));
        layer.glow.setXYZ(j, color.r, color.g, color.b);
      });
      layer.mesh.instanceMatrix.needsUpdate = true;
      if (layer.mesh.instanceColor) layer.mesh.instanceColor.needsUpdate = true;
      layer.glow.needsUpdate = true;

      color.copy(EDGE_BASE).lerp(EDGE_VERIFIED, verified).lerp(EDGE_RELEASE, state.release);
      if (signalLayer === i) color.lerp(tint.copy(AMBER).lerp(LAVENDER, cooling), .48);
      layer.edgeMaterial.color.copy(color);
      layer.edgeMaterial.opacity = .45 + .35 * Math.max(flash, state.release);
    });
    // Scope brackets close in around each finding, then fade once repair begins.
    bracketMaterial.opacity = state.scope * (1 - state.repair) * .95;
    const bracketScale = 1 + (1 - state.scope) * .35;
    // The logged risk keeps its bracket, quieter, all the way to handover.
    riskMaterial.opacity = state.scope * (.85 - .35 * state.repair);
    for (const layer of layers) for (const { line, base, deferred } of layer.brackets) {
      line.scale.copy(base).multiplyScalar(deferred ? 1 + (1 - state.scope) * .35 : bracketScale);
      line.visible = (deferred ? riskMaterial : bracketMaterial).opacity > .01;
    }

    // Conduits follow the layers they connect; broken ones dangle until repaired.
    root.updateMatrixWorld(true);
    CONDUITS.forEach(([gap, cx, cz, broken], i) => {
      const a = va.set(cx, -SLAB.h / 2, cz).applyMatrix4(layers[gap].group.matrix);
      const b = vb.set(cx, SLAB.h / 2, cz).applyMatrix4(layers[gap + 1].group.matrix);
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
      conduits.setColorAt(i, color);
    });
    conduits.instanceMatrix.needsUpdate = true;
    if (conduits.instanceColor) conduits.instanceColor.needsUpdate = true;

    // Scanner sheet: amber top-to-bottom while assessing, lavender bottom-to-top while verifying.
    const top = layerY(0, spacing) + .55;
    const bottom = layerY(LAYERS.length - 1, spacing) - .35;
    const assessing = state.scanAssess > 0 && state.scanAssess < 1;
    const verifying = state.scanVerify > 0 && state.scanVerify < 1;
    scan.visible = assessing || verifying;
    if (assessing) {
      scan.position.y = top + (bottom - top) * state.scanAssess;
      scanMaterial.color.setRGB(1, .62, .3);
      scanMaterial.opacity = Math.sin(Math.PI * state.scanAssess) * .6;
    } else if (verifying) {
      scan.position.y = bottom + (top - bottom) * state.scanVerify;
      scanMaterial.color.copy(LAVENDER);
      scanMaterial.opacity = Math.sin(Math.PI * state.scanVerify) * .6;
    }
    groundUniforms.uPool.value = .55 + .45 * state.release;
    // Light follows the story: the rim cools to lavender while verifying, the key warms at handover.
    const verifyLight = cooling;
    groundUniforms.uVerify.value = verifyLight * .6;
    rim.intensity = 2.1 + .9 * verifyLight;
    key.intensity = 1.9 + .45 * state.release;
    // On narrow screens the ring sits behind the chapter copy, so it stays a faint trace.
    ringMaterial.opacity = state.release * (layout === "narrow" ? .3 : .85);
    ring.visible = state.release > .01;

    signalPoints[0].set(-1.66, FLOOR_Y + .025, .98);
    for (let i = 2; i < 12; i++) {
      const socket = i <= 6 ? 1 : -1;
      signalPoints[i].set(socket * 1.55, .04, socket * -1.02).applyMatrix4(layers[signalLayers[i]].group.matrixWorld);
    }
    signalPoints[1].copy(signalPoints[2]).setY(FLOOR_Y + .025);
    signalPoints[12].copy(signalPoints[11]).setY(FLOOR_Y + .025);
    signalPoints[13].set(...SIGNAL_OUTPUT);
    emitter.position.lerpVectors(signalPoints[at], signalPoints[at + 1], blend);
    const from = signalPoints[Math.max(0, at - 1)];
    const through = signalPoints[at];
    trailPosition.setXYZ(0, from.x, from.y, from.z);
    trailPosition.setXYZ(1, through.x, through.y, through.z);
    trailPosition.setXYZ(2, emitter.position.x, emitter.position.y, emitter.position.z);
    trailPosition.needsUpdate = true;
    trailMaterial.color.copy(AMBER).lerp(LAVENDER, cooling);
    emitterMaterial.color.copy(IVORY).lerp(LAVENDER, cooling);

    frameCoreCamera(camera, state, layout, pointerY);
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
    return { state, anchors, signal: { progress: cursor / 13, layer: signalLayer, cooling } };
  }

  function resize(w: number, h: number, nextLayout: Layout) {
    width = Math.max(1, w);
    height = Math.max(1, h);
    layout = nextLayout;
    renderer.setSize(width, height, false);
    setCoreViewport(camera, width, height, layout);
    frameCoreCamera(camera, coreState(5), layout, 0);
    camera.updateMatrixWorld();
    outputX = (projectSignalOutput(camera).x + 1) / 2;
  }

  // Compile shaders without blocking where KHR_parallel_shader_compile is available.
  scan.visible = true;
  await renderer.compileAsync(scene, camera);
  scan.visible = false;
  performance.mark("core:compiled");

  return {
    update,
    resize,
    get signalOutputX() { return outputX; },
    get pixelRatio() { return pixelRatio; },
    setPixelRatio(ratio: number) {
      pixelRatio = ratio;
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    },
    dispose() {
      for (const item of disposables) item.dispose();
      for (const layer of layers) layer.mesh.dispose();
      conduits.dispose();
      scene.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
