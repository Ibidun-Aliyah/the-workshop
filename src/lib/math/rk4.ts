/**
 * RK4 — the classic 4th-order Runge–Kutta method for differential equations.
 *
 * A differential equation tells you how fast a state is changing:
 *     dx/dt = f(t, x)
 * To step forward in time by h, RK4 "tastes" the slope four times —
 * at the start, twice in the middle, and at the end — and takes a weighted
 * average (1, 2, 2, 1)/6. Like checking the weather at 4 points of your
 * journey instead of only when you leave the house.
 *
 * Every simulation in the app (arm, motor, balancing robot, battery) uses this.
 */

export type State = number[];
/** Returns dx/dt for the given time and state. */
export type Derivative = (t: number, x: State) => State;

const addScaled = (x: State, k: State, s: number): State => x.map((xi, i) => xi + s * k[i]);

/** Advance the state by one step of size h. */
export function rk4Step(f: Derivative, t: number, x: State, h: number): State {
  const k1 = f(t, x);
  const k2 = f(t + h / 2, addScaled(x, k1, h / 2));
  const k3 = f(t + h / 2, addScaled(x, k2, h / 2));
  const k4 = f(t + h, addScaled(x, k3, h));
  return x.map((xi, i) => xi + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}

/** Simulate from t0 to t1 with fixed step h. Returns every time and state (for plots). */
export function rk4Solve(
  f: Derivative,
  x0: State,
  t0: number,
  t1: number,
  h: number,
): { t: number[]; x: State[] } {
  if (h <= 0) throw new Error('Step size h must be positive');
  const ts = [t0];
  const xs = [x0.slice()];
  let t = t0;
  let x = x0.slice();
  const n = Math.round((t1 - t0) / h);
  for (let i = 0; i < n; i++) {
    x = rk4Step(f, t, x, h);
    t = t0 + (i + 1) * h; // avoids round-off creeping in from repeated t += h
    ts.push(t);
    xs.push(x);
  }
  return { t: ts, x: xs };
}
