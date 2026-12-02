import { describe, expect, it } from 'vitest';
import { rk4Solve, rk4Step } from './rk4';

describe('RK4 solver', () => {
  it('one step of dx/dt = -x matches the hand calculation', () => {
    // Hand calculation, x0 = 1, h = 0.1:
    // k1 = -1, k2 = -(1 - 0.05) = -0.95, k3 = -(1 - 0.0475) = -0.9525,
    // k4 = -(1 - 0.09525) = -0.90475
    // x1 = 1 + 0.1/6 * (-1 - 1.9 - 1.905 - 0.90475) = 0.9048375
    const x1 = rk4Step((_t, x) => [-x[0]], 0, [1], 0.1);
    expect(x1[0]).toBeCloseTo(0.9048375, 10);
  });

  it('exponential decay matches e^(-t) to high accuracy', () => {
    const { t, x } = rk4Solve((_t, s) => [-s[0]], [1], 0, 5, 0.01);
    const last = x[x.length - 1][0];
    expect(t[t.length - 1]).toBeCloseTo(5, 12);
    expect(last).toBeCloseTo(Math.exp(-5), 9);
  });

  it('a spring (simple harmonic oscillator) keeps its energy', () => {
    // x'' = -ω²x, ω = 2 rad/s. Exact: x = cos(2t). Energy ∝ v² + ω²x² stays constant.
    const w = 2;
    const { x } = rk4Solve((_t, s) => [s[1], -w * w * s[0]], [1, 0], 0, 10, 0.001);
    const end = x[x.length - 1];
    expect(end[0]).toBeCloseTo(Math.cos(w * 10), 6);
    const energy = end[1] ** 2 + w * w * end[0] ** 2;
    expect(energy).toBeCloseTo(w * w, 6);
  });

  it('rejects a zero or negative step', () => {
    expect(() => rk4Solve((_t, s) => s, [1], 0, 1, 0)).toThrow();
  });
});
