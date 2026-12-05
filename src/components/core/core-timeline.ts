// Pure scroll-to-scene mapping for the System Core sequence.
// `f` is the chapter position: 0 = first chapter centred, CHAPTERS.length - 1 = last chapter centred.
// Every value is a continuous function of `f`, so reverse scrolling replays the exact same states.

export const CHAPTERS = [
  { id: "gap", label: "The gap" },
  { id: "assess", label: "Assess" },
  { id: "scope", label: "Scope" },
  { id: "repair", label: "Repair" },
  { id: "verify", label: "Verify" },
  { id: "release", label: "Hand over" },
] as const;

export const LAYERS = [
  { id: "interface", name: "Interface", role: "Screens and customer flows" },
  { id: "integrations", name: "Integrations", role: "APIs, payments and messaging" },
  { id: "access", name: "Access", role: "Sign-in, roles and permissions" },
  { id: "data", name: "Data", role: "Records, migrations and recovery" },
  { id: "delivery", name: "Delivery", role: "Environments, deploys and rollback" },
] as const;

/** Findings per layer in the illustrative model (index matches LAYERS). */
export const FINDINGS = [1, 2, 0, 1, 1] as const;
/** Findings logged as known risks rather than fixed in this scope (index matches LAYERS). */
export const DEFERRED = [0, 0, 0, 1, 0] as const;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
/** Eased 0..1 ramp between a and b. */
export const seg = (f: number, a: number, b: number) => smooth((f - a) / (b - a));

/**
 * Continuous motion through the chapter keyframes.
 *
 * 1. Time remap: inside each chapter interval u ∈ [0, 1] maps to u − LINGER·sin(2πu)/2π. Its slope is
 *    1 − LINGER·cos(2πu): 35% of the average speed at a chapter centre (time to read) and 165% midway,
 *    and identical on both sides of every chapter, so speed never drops to zero and no stage restarts
 *    from rest. Strictly increasing, so reverse scrolling retraces exactly the same path.
 * 2. Monotone cubic (Fritsch–Carlson) through the keyframes: C¹-smooth across chapters and never
 *    overshooting, so explode/misalign stay within their keyframe range.
 */
const LINGER = .65;
export function remap(f: number) {
  const k = Math.floor(f);
  const u = f - k;
  return k + u - LINGER * Math.sin(2 * Math.PI * u) / (2 * Math.PI);
}

/** Fritsch–Carlson monotone cubic through values at t = 0, 1, 2, … */
export function monotoneCurve(values: readonly number[]) {
  const n = values.length;
  const delta = values.slice(1).map((v, i) => v - values[i]);
  const tangent = values.map((_, i) => i === 0 ? delta[0] : i === n - 1 ? delta[n - 2] : delta[i - 1] * delta[i] <= 0 ? 0 : (delta[i - 1] + delta[i]) / 2);
  for (let i = 0; i < n - 1; i++) {
    if (delta[i] === 0) { tangent[i] = tangent[i + 1] = 0; continue; }
    const a = tangent[i] / delta[i], b = tangent[i + 1] / delta[i];
    const s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); tangent[i] = t * a * delta[i]; tangent[i + 1] = t * b * delta[i]; }
  }
  return (t: number) => {
    if (t <= 0) return values[0];
    if (t >= n - 1) return values[n - 1];
    const k = Math.floor(t);
    const u = t - k, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * values[k] + (u3 - 2 * u2 + u) * tangent[k] + (-2 * u3 + 3 * u2) * values[k + 1] + (u3 - u2) * tangent[k + 1];
  };
}

// Keep a consistent reading direction for the UI. Each focus tilts the active pane toward the camera.
const YAW = monotoneCurve([.24, -.06, .19, -.16, .08, -.10]);
const EXPLODE = monotoneCurve([.28, .84, .86, .86, .78, 0]);
const MISALIGN = monotoneCurve([.85, .36, .32, 0, 0, 0]);
const CAM_DISTANCE = monotoneCurve([11.8, 12.7, 12.3, 12.6, 12.9, 12.7]);
const CAM_ELEVATION = monotoneCurve([.32, .31, .31, .32, .31, .31]);

export interface CoreState {
  yaw: number;
  explode: number;
  focus: number[];
  misalign: number;
  distance: number;
  elevation: number;
  /** Amber assessment scan, 0 = top, 1 = bottom. Visible only while 0 < scan < 1. */
  scanAssess: number;
  /** Lavender verification scan, 0 = bottom, 1 = top. */
  scanVerify: number;
  /** Per-layer: findings revealed by the assessment scan. */
  revealed: number[];
  /** Per-layer: verified by the second scan. */
  verified: number[];
  scope: number;
  repair: number;
  release: number;
}

export function coreState(f: number): CoreState {
  const t = remap(Math.min(CHAPTERS.length - 1, Math.max(0, f)));
  const scanAssess = seg(f, .20, .98);
  const scanVerify = seg(f, 3.60, 4.12);
  const layerCount = LAYERS.length;
  return {
    yaw: YAW(t),
    explode: EXPLODE(t),
    focus: LAYERS.map((_, i) => 1 - smooth(Math.abs(t - i))),
    misalign: MISALIGN(t),
    distance: CAM_DISTANCE(t),
    elevation: CAM_ELEVATION(t),
    scanAssess,
    scanVerify,
    revealed: LAYERS.map((_, i) => seg(scanAssess, i / layerCount, (i + .55) / layerCount)),
    verified: LAYERS.map((_, i) => seg(scanVerify, (layerCount - 1 - i) / layerCount, (layerCount - .45 - i) / layerCount)),
    scope: seg(f, 1.35, 1.95),
    repair: seg(f, 2.25, 2.92),
    release: seg(f, 4.16, 4.88),
  };
}

/**
 * The homepage signal's route through the model runs along the model's own conduits (see the engine's
 * route points). Four phases, each tied to the chapter it illustrates:
 * 1. Assess: in through the Interface port, down conduit column A with the assessment scan, until it
 *    reaches the broken conduit under Data and waits there (the finding).
 * 2. Repair: rides the conduit as it reconnects, through Delivery to the platform and across it.
 * 3. Verify: climbs conduit column B with the verification scan, back to the Interface port.
 * 4. Hand over: straight down the reassembled stack and out through the release ring.
 * [first route point, last route point, start f, end f]. Monotone in `f`, so reverse scrolling retraces it.
 */
export const SIGNAL_PHASES = [[0, 10, 0, .95], [10, 14, 2.82, 3.18], [14, 25, 3.18, 4.12], [25, 27, 4.18, 4.7]] as const;
export const SIGNAL_ROUTE_END = 27;
/** Chapter position at which the signal has left the model through the release ring. */
export const SIGNAL_EXIT_F = 4.7;

/** Active phase and its eased progress for chapter position f. */
export function signalPhase(f: number) {
  let phase = 0;
  for (let i = 0; i < SIGNAL_PHASES.length; i++) if (f >= SIGNAL_PHASES[i][2]) phase = i;
  const [, , a, b] = SIGNAL_PHASES[phase];
  return { phase, u: seg(f, a, b) };
}

/** Status text for a layer label; returns null when the label should be hidden. */
export function layerStatus(state: CoreState, layer: number) {
  if (state.explode < .45) return null;
  const findings = FINDINGS[layer];
  const fixes = findings - DEFERRED[layer];
  const risk = DEFERRED[layer] ? "1 risk logged" : "";
  if (state.verified[layer] > .5) return risk ? `Verified · ${risk}` : "Verified";
  if (state.repair > .5) return fixes ? "Repaired" : risk ? "Risk logged" : "No change";
  if (state.scope > .5) return fixes ? `In scope · ${fixes} ${fixes === 1 ? "fix" : "fixes"}` : risk ? "Logged as a known risk" : "No change";
  if (state.revealed[layer] > .5) return findings ? `${findings} ${findings === 1 ? "finding" : "findings"}` : "No findings";
  return "Not yet reviewed";
}

/** Map a scroll offset to chapter position `f`, given each chapter's centre offset. */
export function chapterPosition(scrollCentre: number, centres: readonly number[]) {
  if (!centres.length) return 0;
  if (scrollCentre <= centres[0]) return 0;
  for (let i = 0; i < centres.length - 1; i++) {
    if (scrollCentre < centres[i + 1]) return i + (scrollCentre - centres[i]) / (centres[i + 1] - centres[i]);
  }
  return centres.length - 1;
}
