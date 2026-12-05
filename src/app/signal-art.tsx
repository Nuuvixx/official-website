import { SignalHead, SignalPiece } from "@/components/motion/signal-parts";
import signal from "@/components/motion/thread.module.css";
import styles from "./page.module.css";

/*
 * The painted ring in horizon-wide.webp (1536 × 1024), fitted to the dark band of the structure:
 * an ellipse centred at (894, 612), radii 115 × 125, standing on the ground at y = 660. Everything
 * below is in artwork pixels inside a box registered to the image's object-fit: cover crop, so it
 * stays on the structure at every viewport size and moves with the landscape camera.
 */
const RIM_LEFT = "M894 487 A115 125 0 0 0 788 660";
const RIM_RIGHT = "M894 487 A115 125 0 0 1 1000 660";
const RING = "M788 660 A115 125 0 0 1 894 487 A115 125 0 0 1 1000 660";

/**
 * The landing: once the signal touches the apex, light runs down both sides of the actual rim (--rim),
 * then the ring and the ground beneath it warm (--glow). Both are written by the page's signal
 * timeline (motion/Thread.tsx) from the moment the signal lands.
 */
export function PortalSignal() {
  return (
    <svg className={styles.gate} data-closing-gate viewBox="0 0 1536 1024" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="portal-reflection">
          <stop stopColor="#ffbb80" stopOpacity=".5" />
          <stop offset=".55" stopColor="#ff996a" stopOpacity=".18" />
          <stop offset="1" stopColor="#ff996a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className={styles.horizonLight} cx="894" cy="684" rx="190" ry="40" fill="url(#portal-reflection)" data-portal-reflection />
      <path className={styles.ringBand} d={RING} data-portal-glow />
      <path className={styles.ringLine} d={RING} />
      <SignalPiece name="rim-left" d={RIM_LEFT} drawn />
      <SignalPiece name="rim-right" d={RIM_RIGHT} drawn />
      <SignalHead name="rim-left" />
      <SignalHead name="rim-right" />
    </svg>
  );
}

/**
 * The signal's origin: the tower in the hero artwork. Drawn inside the hero, above the artwork and its
 * shading but beneath the copy (on phones the tower stands behind the paragraph), in hero pixels.
 */
export function HeroSignal() {
  return (
    <svg className={styles.heroSignal} data-signal-hero aria-hidden="true" focusable="false">
      <SignalPiece name="hero" />
      <circle className={signal.beaconHalo} data-beacon r={12} />
      <circle className={signal.beacon} data-beacon data-signal-origin r={3.2} />
      <SignalHead />
    </svg>
  );
}

/** The approach through the sky, in stage pixels (outside the camera plate, so it is not scaled). */
export function SkySignal() {
  return (
    <svg className={signal.layer} data-signal-sky aria-hidden="true" focusable="false">
      <SignalPiece name="sky" />
      <SignalHead />
    </svg>
  );
}
