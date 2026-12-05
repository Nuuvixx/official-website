import styles from "./thread.module.css";

/**
 * One drawable stretch of the signal: a soft halo under a bright core, both pathLength-normalised.
 * `drawn` renders it complete before any script runs (the settled state without JavaScript).
 */
export function SignalPiece({ name, d, drawn = false }: { name: string; d?: string; drawn?: boolean }) {
  const style = drawn ? { strokeDashoffset: 0 } : undefined;
  return (
    <g className={styles.piece} data-piece={name} data-drawn={drawn ? "" : undefined}>
      <path className={styles.halo} pathLength={1} d={d} style={style} />
      <path className={styles.core} pathLength={1} d={d} style={style} />
    </g>
  );
}

/** The signal's leading point. Shown only by the layer that currently carries the signal. */
export function SignalHead({ name = "head" }: { name?: string }) {
  return (
    <g className={styles.head} data-signal-head={name}>
      <circle className={styles.headHalo} r={11} />
      <circle className={styles.headCore} r={2.6} />
    </g>
  );
}

/** Gradient for every leading point and the tower beacon; defined once, in the page overlay. */
export function SignalDefs() {
  return (
    <defs>
      <radialGradient id="signal-head-glow">
        <stop offset="0" stopColor="#fff1d6" stopOpacity=".95" />
        <stop offset=".3" stopColor="#ffc07a" stopOpacity=".5" />
        <stop offset="1" stopColor="#ff9d55" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

const drawn = new WeakMap<Element, number>();

/** Set how much of a piece is drawn (0..1). Writes only when the value changes. */
export function drawPiece(piece: Element | null | undefined, progress: number) {
  if (!piece) return;
  const value = Math.round(progress * 10000) / 10000;
  if (drawn.get(piece) === value) return;
  drawn.set(piece, value);
  const offset = String(1 - value);
  for (const path of piece.children) (path as SVGPathElement).style.strokeDashoffset = offset;
  piece.toggleAttribute("data-drawn", value > 0);
}

/** Replace a piece's route. Clears the cached progress so the next draw is applied. */
export function shapePiece(piece: Element | null | undefined, d: string) {
  if (!piece) return;
  const path = piece.children[1] as SVGPathElement | undefined;
  if (!path || path.getAttribute("d") === d) return;
  for (const child of piece.children) child.setAttribute("d", d);
}

/** Move a leading point to a fraction of a piece's length, or hide it. */
export function placeHead(head: SVGGElement | null | undefined, piece: Element | null | undefined, progress: number | null) {
  if (!head) return;
  if (!piece || progress === null) {
    if (head.hasAttribute("data-on")) head.removeAttribute("data-on");
    return;
  }
  const path = piece.children[1] as SVGPathElement;
  const point = path.getPointAtLength(path.getTotalLength() * progress);
  head.setAttribute("transform", `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`);
  if (!head.hasAttribute("data-on")) head.setAttribute("data-on", "");
}
