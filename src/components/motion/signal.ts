// The homepage signal's single timeline.
//
// One line of light leaves the tower in the hero, passes through the System Core model, runs along
// Studio and Labs, wraps the workbench and lands on the ring in the closing landscape. It is drawn by
// several coordinated layers (the page overlay, the Core's stage, the WebGL model and the landscape),
// because each of those moves differently: the hero artwork has parallax, the Core and the landscape
// are pinned. Every layer derives its progress from the same input, the native scroll position, using
// the windows defined here, so neighbouring pieces hand over at the same instant and at the same point.
//
// Rule of thumb: the signal's leading point rides at HEAD_LINE of the viewport. A piece of route at
// document height y is reached when scrollY = y - HEAD_LINE * viewport height.

export const HEAD_LINE = .62;

export const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);

/** 0 before `start`, 1 after `end`, linear between. */
export function windowProgress(scroll: number, start: number, end: number) {
  if (end <= start) return scroll >= end ? 1 : 0;
  return clamp01((scroll - start) / (end - start));
}

/** Scroll position at which the signal leaves the hero and enters the System Core stage. */
export function coreEntryScroll(coreTop: number, viewport: number) {
  return Math.max(coreTop - HEAD_LINE * viewport, coreTop * .35);
}

/** Scroll position at which the signal leaves the System Core stage into Studio. */
export function coreExitScroll(coreBottom: number, viewport: number) {
  return coreBottom - HEAD_LINE * viewport;
}

/** Shared stroke treatment (CSS pixels). The page, the Core stage and the landscape all use it. */
export const SIGNAL_STROKE = { core: 2, halo: 7 } as const;
