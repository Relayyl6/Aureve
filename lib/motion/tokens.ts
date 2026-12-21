/**
 * Motion tokens from MOTION.md §2 and §11.
 * Single source of truth shared between Motion for React and 3D scene choreography.
 */
export const ease = {
  outExpo: [0.16, 1, 0.3, 1],
  inOutQuart: [0.76, 0, 0.24, 1],
  outQuint: [0.22, 1, 0.36, 1],
  inOutSine: [0.37, 0, 0.63, 1],
  linear: [0, 0, 1, 1],
} as const;

export const dur = {
  xs: 0.15,
  sm: 0.3,
  md: 0.6,
  lg: 0.9,
  xl: 1.4,
} as const;

export const spring = {
  soft: { type: "spring", stiffness: 120, damping: 22, mass: 0.9 },
  snappy: { type: "spring", stiffness: 420, damping: 34 },
  sheet: { type: "spring", stiffness: 300, damping: 36 },
} as const;

export const stagger = {
  chars: 0.018,
  words: 0.06,
  items: 0.07,
  cards: 0.1,
} as const;

export const viewport = {
  once: true,
  margin: "0px 0px -12% 0px",
  amount: 0.2,
} as const;

export const gallery = {
  moveMs: 2200,
  titleSwapAt: 0.25,
  pullBack: 1.28,
  wipeMs: 800,
  settleMs: 1200,
  flyInMs: 900,
  placardDelayMs: 600,
} as const;

export const line = {
  tiltMaxDeg: 6,
  tiltFromVelocity: 0.012,
  enterStaggerMs: 100,
  enterMs: 600,
} as const;

export const route = {
  dimMs: 350,
  revealMs: 600,
  blurPx: 12,
  startOpacity: 0.4,
} as const;

export const drawer = {
  openMs: 350,
  blurPx: 10,
  dim: 0.55,
  populateDelayMs: 300,
} as const;

export const modal = {
  openMs: 250,
  blurPx: 14,
  dim: 0.7,
} as const;

export const menu = {
  dropMs: 150,
  rise: 6,
} as const;

export const coverflow = {
  swapMs: 500,
  rotateDeg: 60,
  visible: 7,
} as const;
