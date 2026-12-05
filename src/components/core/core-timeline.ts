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
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Interpolate per-chapter keyframes. Transitions happen in the middle 76% between two chapter
 * centres, so each chapter holds a still state while its text is read.
 */
export function keyframes(values: readonly number[], f: number) {
  const last = values.length - 1;
  if (f <= 0) return values[0];
  if (f >= last) return values[last];
  const k = Math.floor(f);
  return mix(values[k], values[k + 1], seg(f - k, .12, .88));
}

const YAW = [0.62, -0.42, -1.22, -2.15, -3.25, 0.62 - Math.PI * 2];
const EXPLODE = [0.18, 1, 1, 0.9, 0.9, 0];
const MISALIGN = [1, 0.32, 0.26, 0, 0, 0];
const CAM_DISTANCE = [11.6, 13.6, 13, 13.2, 13.6, 11];
const CAM_ELEVATION = [0.36, 0.2, 0.3, 0.4, 0.17, 0.34];

export interface CoreState {
  yaw: number;
  explode: number;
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
  const scanAssess = seg(f, .2, .92);
  const scanVerify = seg(f, 3.18, 3.92);
  const layerCount = LAYERS.length;
  return {
    yaw: keyframes(YAW, f),
    explode: keyframes(EXPLODE, f),
    misalign: keyframes(MISALIGN, f),
    distance: keyframes(CAM_DISTANCE, f),
    elevation: keyframes(CAM_ELEVATION, f),
    scanAssess,
    scanVerify,
    revealed: LAYERS.map((_, i) => seg(scanAssess, i / layerCount, (i + .55) / layerCount)),
    verified: LAYERS.map((_, i) => seg(scanVerify, (layerCount - 1 - i) / layerCount, (layerCount - .45 - i) / layerCount)),
    scope: seg(f, 1.2, 1.8),
    repair: seg(f, 2.14, 2.86),
    release: seg(f, 4.16, 4.88),
  };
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
