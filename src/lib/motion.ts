/**
 * Shared motion tokens, mirroring the CSS custom properties in globals.css so
 * JS-driven animation and CSS transitions keep one timing. The values are the
 * app's (the desktop app's DESIGN.md, Tokens): fast 110ms, standard 240ms, panel
 * 260ms, one easing curve. `explain` is the web-only cable seat (design.md
 * A2). Do not invent a new spring or curve per component.
 */
export const DUR = {
  instant: 0.08,
  fast: 0.11,
  base: 0.24,
  slow: 0.26,
  explain: 0.7,
} as const;

const CURVE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export const EASE = {
  /** general UI motion */
  standard: CURVE,
  /** entrances and reveals: the same curve; Spec Grammar has one */
  out: CURVE,
};

/** One spring for selection movement (underline travel), no overshoot. */
export const SPRING = { type: "spring" as const, stiffness: 420, damping: 42, mass: 1 };
