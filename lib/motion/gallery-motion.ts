/**
 * Single source of truth for ALL curved hallway, focused-picture, and collection clothesline timings.
 * Every duration, easing curve, wheel sensitivity, damping rate, and single-card swipe lock
 * lives here so tuning motion never requires hunting across components.
 */
const FOCUS_MOTION = {
  /** Zoom into a selected picture (soft start + gentle settle) */
  enterDurationSec: 1.05,
  /** Pull back from focused view to the hallway */
  exitDurationSec: 0.85,
  /** Glide between adjacent paintings while in focused view (strictly one card at a time) */
  cardGlideDurationSec: 0.72,
  /** Minimum cooldown (ms) between focused card steps to swallow hard swipes & wheel bursts */
  stepLockMs: 660,
  /** Progress threshold (0-1) after which a focused transition may accept the next single step */
  stepUnlockProgress: 0.92,
  /** Minimum horizontal pointer/touch swipe distance (px) to advance by +/- 1 card in focus */
  swipeThresholdPx: 34,
  /** Minimum wheel delta to advance a focused card (ignores micro-nudges) */
  wheelMinDelta: 12,
  /** Max inter-event gap (ms) treated as part of an ongoing trackpad momentum tail */
  wheelMomentumTailMs: 120,
  /** Hard swipes and rapid flicks in focused view always clamp strictly to +/- 1 card */
  clampSingleCard: true,
  /** Residual cursor tilt multiplier while inspecting a focused artwork */
  pointerTiltScale: 0.25,
} as const;

const HALLWAY_MOTION = {
  /** Slower, intentional wheel pace down the curved hallway */
  wheelSensitivity: 0.0068,
  /** Maximum arc-length step (m) per single wheel event so fast flicks never jump */
  maxStepDeltaPerWheel: 0.62,
  /** Immediate 1:1 pointer/touch drag sensitivity (m per px) */
  dragSensitivity: 0.0125,
  /** Maximum drag coasting velocity (m per 60fps frame) */
  maxDragVelocity: 0.24,
  /** Per-frame (60fps) inertia decay multiplier while coasting */
  inertiaDecayPerFrame: 0.92,
  /** Velocity floor below which coasting inertia zeroes cleanly */
  inertiaStopEpsilon: 0.0004,
  /** Exponential walk smoothing rate (lower = smoother flowing glide) */
  walkSmoothingRate: 4.4,
  /** Max cursor look-around angles in degrees */
  pointerYawMaxDeg: 14,
  pointerPitchMaxDeg: 6,
  pointerRollMaxDeg: 1,
} as const;

const POINTER_MOTION = {
  /** Click vs drag movement threshold (px) */
  clickMaxMovePx: 7,
  /** Click vs drag duration threshold (ms) */
  clickMaxDurationMs: 320,
  /** Idle duration (ms) before pointer look-around gently recenters */
  idleResetMs: 2000,
  /** Exponential smoothing rate for look-around tilt */
  tiltSmoothingRate: 5,
  /** Exponential smoothing rate for artwork hover lift */
  hoverSmoothingRate: 18,
  /** Exponential smoothing rate for the desktop cursor-following chip */
  chipFollowRate: 14,
  /** Telemetry emit cadence (ms) */
  telemetryIntervalMs: 85,
} as const;

const CLOTHESLINE_MOTION = {
  /** Horizontal wheel travel gain (px per wheel unit) */
  wheelGain: 1.05,
  /** Clamp per-wheel-event travel (px) so fast trackpad flicks stay calm */
  maxWheelStepPx: 140,
  /** Converts wheel step into smooth coasting velocity */
  wheelVelocityFactor: 6.2,
  /** Maximum strip velocity from wheel input (px/s) */
  maxVelocity: 3000,
  /** Maximum release velocity from pointer drag flicks (px/s) */
  maxDragFlickVelocity: 2600,
  /** Maximum carryover velocity when snapping strictly one card on swipe (px/s) */
  singleCardStepMaxVelocity: 1600,
  /** Critically damped spring natural frequency for sheet centering (rad/s) */
  springOmega: 14.5,
  /** Reduced-motion spring frequency (rad/s) */
  springOmegaReduced: 26,
  /** Exponential velocity damping rate while coasting (1/s) */
  inertiaDecayRate: 4.2,
  /** Velocity threshold below which the strip snaps to the nearest sheet (px/s) */
  autoSnapVelocityThreshold: 150,
  /** Idle pause (ms) after last input before auto-snapping */
  autoSnapIdleMs: 75,
  /** Pointer drag threshold (px) to distinguish drag from click */
  dragMoveThresholdPx: 6,
  /** Minimum horizontal swipe distance (px) to advance strictly one card */
  swipeSnapThresholdPx: 36,
  /** Minimum flick velocity (px/s) to advance strictly one card on short quick flicks */
  swipeSnapVelocityThreshold: 380,
  /** Sway meter smoothing rate */
  swaySmoothingRate: 11,
  /** Wire draw-in transition duration (ms) */
  wireDrawDurationMs: 500,
  /** Entrance drop stagger per sheet (ms) */
  sheetEnterStaggerMs: 60,
  /** Entrance drop duration per sheet (ms) */
  sheetEnterDurationMs: 420,
} as const;

export const GALLERY_MOTION = {
  focus: FOCUS_MOTION,
  hallway: HALLWAY_MOTION,
  pointer: POINTER_MOTION,
  clothesline: CLOTHESLINE_MOTION,

  /** Derived flat aliases preserved for compatibility with existing callers/tests */
  focusEnterDurationSec: FOCUS_MOTION.enterDurationSec,
  focusExitDurationSec: FOCUS_MOTION.exitDurationSec,
  focusCardGlideDurationSec: FOCUS_MOTION.cardGlideDurationSec,
  focusSwipeThresholdPx: FOCUS_MOTION.swipeThresholdPx,
  focusWheelLockMs: FOCUS_MOTION.stepLockMs,
  focusWheelMinDelta: FOCUS_MOTION.wheelMinDelta,
  focusClampSingleCard: FOCUS_MOTION.clampSingleCard,
  walkWheelGain: HALLWAY_MOTION.wheelSensitivity,
  walkWheelMaxStep: HALLWAY_MOTION.maxStepDeltaPerWheel,
  walkDragGain: HALLWAY_MOTION.dragSensitivity,
  walkDampingRate: HALLWAY_MOTION.walkSmoothingRate,
  walkInertiaDecay: HALLWAY_MOTION.inertiaDecayPerFrame,
  clickMaxMovePx: POINTER_MOTION.clickMaxMovePx,
  clickMaxDurationMs: POINTER_MOTION.clickMaxDurationMs,
  clotheslineWheelGain: CLOTHESLINE_MOTION.wheelGain,
  clotheslineMaxVelocity: CLOTHESLINE_MOTION.maxVelocity,
  clotheslineSpringOmega: CLOTHESLINE_MOTION.springOmega,
  clotheslineInertiaDecay: CLOTHESLINE_MOTION.inertiaDecayRate,
} as const;

export type GalleryMotionConfig = typeof GALLERY_MOTION;

/**
 * Soft-start, gentle-settle quintic ease-in-out curve for zooming into/out of a painting.
 * C2-continuous at both endpoints (zero velocity and zero acceleration at start and settle).
 */
export function easeSoftStartGentleSettle(t: number): number {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  return x < 0.5
    ? 16 * x * x * x * x * x
    : 1 - Math.pow(-2 * x + 2, 5) / 2;
}

/**
 * C1-continuous soft-onset, long-settle curve for single-card glides in focused mode.
 * Begins gently, carries confident mid-glide momentum, and settles gracefully onto the next card.
 */
export function easeFocusedCardGlide(t: number): number {
  const x = t < 0 ? 0 : t > 1 ? 1 : t;
  const split = 0.3;
  const p1 = 2.6;
  const p2 = 3.5;
  const r1 = p1 / split;
  const r2 = p2 / (1 - split);
  const k1 = r2 / (r1 + r2);
  return x < split
    ? k1 * Math.pow(x / split, p1)
    : 1 - (1 - k1) * Math.pow((1 - x) / (1 - split), p2);
}
