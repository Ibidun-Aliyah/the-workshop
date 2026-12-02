import { describe, expect, it } from 'vitest';
import { deg, forwardKinematics, inverseKinematics, rad, reachLimits } from './twoLink';

const L1 = 0.12;
const L2 = 0.1;

describe('forward kinematics', () => {
  it('straight arm along x reaches L1 + L2', () => {
    const { hand } = forwardKinematics(L1, L2, 0, 0);
    expect(hand.x).toBeCloseTo(0.22, 12);
    expect(hand.y).toBeCloseTo(0, 12);
  });

  it('matches the FK lesson worked example (θ1 = 30°, θ2 = 45°)', () => {
    // Hand calc: xe = 0.12·cos30° = 0.103923, ye = 0.12·sin30° = 0.06
    // x = 0.103923 + 0.10·cos75° = 0.103923 + 0.025882 = 0.129805
    // y = 0.06 + 0.10·sin75° = 0.06 + 0.096593 = 0.156593
    const { elbow, hand } = forwardKinematics(L1, L2, rad(30), rad(45));
    expect(elbow.x).toBeCloseTo(0.103923, 6);
    expect(elbow.y).toBeCloseTo(0.06, 12);
    expect(hand.x).toBeCloseTo(0.129805, 6);
    expect(hand.y).toBeCloseTo(0.156593, 6);
  });

  it('elbow folded back 180° leaves the hand at L1 − L2', () => {
    const { hand } = forwardKinematics(L1, L2, 0, Math.PI);
    expect(hand.x).toBeCloseTo(0.02, 12);
  });
});

describe('inverse kinematics', () => {
  it('matches the IK lesson worked example (target (0.15, 0.08) m, elbow up)', () => {
    // Hand calc: r² = 0.0289, cosθ2 = (0.0289 − 0.0144 − 0.01)/0.024 = 0.1875
    // θ2 = −acos(0.1875) = −79.193°, β = atan2(0.1·sinθ2, 0.12 + 0.1·0.1875) = −35.298°
    // φ = atan2(0.08, 0.15) = 28.072°, θ1 = φ − β = 63.371°
    const s = inverseKinematics(L1, L2, 0.15, 0.08, 'up')!;
    expect(s.steps.r2).toBeCloseTo(0.0289, 12);
    expect(s.steps.cosT2).toBeCloseTo(0.1875, 12);
    expect(deg(s.t2)).toBeCloseTo(-79.193, 3);
    expect(deg(s.steps.beta)).toBeCloseTo(-35.298, 2);
    expect(deg(s.t1)).toBeCloseTo(63.371, 2);
  });

  it('round trip: IK then FK lands back on the target (both elbow modes, many points)', () => {
    for (let i = 0; i < 200; i++) {
      const r = 0.03 + (0.18 * i) / 200;
      const a = (i * 2.4) % (2 * Math.PI);
      const target = { x: r * Math.cos(a), y: r * Math.sin(a) };
      for (const mode of ['up', 'down'] as const) {
        const s = inverseKinematics(L1, L2, target.x, target.y, mode)!;
        expect(s).not.toBeNull();
        const { hand } = forwardKinematics(L1, L2, s.t1, s.t2);
        expect(hand.x).toBeCloseTo(target.x, 9);
        expect(hand.y).toBeCloseTo(target.y, 9);
        if (mode === 'up') expect(s.t2).toBeLessThanOrEqual(0);
        else expect(s.t2).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('round trip: FK then IK gives back the original angles', () => {
    const t1 = rad(40);
    const t2 = rad(-60);
    const { hand } = forwardKinematics(L1, L2, t1, t2);
    const s = inverseKinematics(L1, L2, hand.x, hand.y, 'up')!;
    expect(s.t1).toBeCloseTo(t1, 9);
    expect(s.t2).toBeCloseTo(t2, 9);
  });

  it('refuses points out of reach', () => {
    expect(inverseKinematics(L1, L2, 0.2, 0.1)).toBeNull(); // r = 0.2236 > 0.22
    expect(inverseKinematics(L1, L2, 0.01, 0)).toBeNull(); // r = 0.01 < 0.02
    expect(reachLimits(L1, L2)).toEqual({ min: expect.closeTo(0.02, 12), max: expect.closeTo(0.22, 12) });
  });

  it('at full stretch both elbow modes agree (singularity: θ2 = 0)', () => {
    const up = inverseKinematics(L1, L2, 0.22, 0, 'up')!;
    const down = inverseKinematics(L1, L2, 0.22, 0, 'down')!;
    expect(up.t2).toBeCloseTo(0, 9);
    expect(down.t2).toBeCloseTo(0, 9);
  });
});
