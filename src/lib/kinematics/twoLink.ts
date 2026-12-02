/**
 * TWO-LINK PLANAR ARM — forward and inverse kinematics.
 *
 * Picture your own arm flat on a table:
 *   - shoulder at the origin (0, 0)
 *   - upper arm length L1, forearm length L2
 *   - θ1 = shoulder angle, measured from the +x axis (the table edge)
 *   - θ2 = elbow angle, measured from the upper arm's direction
 *     (θ2 = 0 means the arm is straight)
 * Angles are in RADIANS inside the code; the UI converts to degrees.
 */

export interface Point {
  x: number;
  y: number;
}

export interface ArmPose {
  elbow: Point;
  hand: Point;
}

/**
 * FORWARD kinematics: angles → positions.
 *   elbow = (L1 cos θ1, L1 sin θ1)               (resolving a vector into components)
 *   hand  = elbow + (L2 cos(θ1+θ2), L2 sin(θ1+θ2)) (vector addition; angles add along the chain)
 */
export function forwardKinematics(L1: number, L2: number, t1: number, t2: number): ArmPose {
  const elbow = { x: L1 * Math.cos(t1), y: L1 * Math.sin(t1) };
  const hand = { x: elbow.x + L2 * Math.cos(t1 + t2), y: elbow.y + L2 * Math.sin(t1 + t2) };
  return { elbow, hand };
}

/** 'up' = elbow above the line from shoulder to hand (θ2 ≤ 0); 'down' = below (θ2 ≥ 0). */
export type ElbowMode = 'up' | 'down';

export interface IkSolution {
  t1: number;
  t2: number;
  /** Intermediate values, shown step by step in the lessons. */
  steps: { r2: number; r: number; cosT2: number; beta: number; phi: number };
}

/** Smallest and largest distance from the shoulder the hand can reach (triangle inequality). */
export function reachLimits(L1: number, L2: number) {
  return { min: Math.abs(L1 - L2), max: L1 + L2 };
}

/**
 * INVERSE kinematics: hand position → angles. Returns null if out of reach.
 *   r² = x² + y²                                    (Pythagoras)
 *   cos θ2 = (r² − L1² − L2²) / (2 L1 L2)           (law of cosines)
 *   θ2 = ± arccos(cos θ2)                           (+ elbow down, − elbow up)
 *   β  = atan2(L2 sin θ2, L1 + L2 cos θ2)           (extra angle the forearm adds, seen from the shoulder)
 *   θ1 = atan2(y, x) − β
 * `tolerance` lets points a hair outside the limits (rounding) snap to the edge.
 */
export function inverseKinematics(
  L1: number,
  L2: number,
  x: number,
  y: number,
  mode: ElbowMode = 'up',
  tolerance = 1e-9,
): IkSolution | null {
  const r2 = x * x + y * y;
  const r = Math.sqrt(r2);
  const { min, max } = reachLimits(L1, L2);
  if (r > max + tolerance || r < min - tolerance) return null;
  let cosT2 = (r2 - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  cosT2 = Math.max(-1, Math.min(1, cosT2)); // clamp rounding errors
  const mag = Math.acos(cosT2);
  const t2 = mode === 'down' ? mag : -mag;
  const beta = Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));
  const phi = Math.atan2(y, x);
  const t1 = phi - beta;
  return { t1: wrapAngle(t1), t2, steps: { r2, r, cosT2, beta, phi } };
}

/** Keeps an angle between −π and π (−180° and 180°). */
export function wrapAngle(a: number): number {
  const w = Math.atan2(Math.sin(a), Math.cos(a));
  return w === -Math.PI ? Math.PI : w;
}

export const deg = (rad: number) => (rad * 180) / Math.PI;
export const rad = (degrees: number) => (degrees * Math.PI) / 180;
