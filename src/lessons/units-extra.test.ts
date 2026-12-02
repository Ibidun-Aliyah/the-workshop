import { describe, expect, it } from 'vitest';
import { parseAnswer } from './check';

describe('units used by the Term-1 lessons', () => {
  it('energy in Wh (also kWh and J)', () => {
    expect(parseAnswer('74 Wh', 'Wh')).toMatchObject({ ok: true, value: expect.closeTo(74, 9) });
    expect(parseAnswer('0.074 kWh', 'Wh')).toMatchObject({ ok: true, value: expect.closeTo(74, 9) });
    expect(parseAnswer('266400 J', 'Wh')).toMatchObject({ ok: true, value: expect.closeTo(74, 6) });
  });
  it('time in hours or minutes', () => {
    expect(parseAnswer('2.5 h', 'h')).toMatchObject({ ok: true, value: expect.closeTo(2.5, 9) });
    expect(parseAnswer('150 min', 'h')).toMatchObject({ ok: true, value: expect.closeTo(2.5, 9) });
  });
  it('current in mA, power in W, force in N', () => {
    expect(parseAnswer('25 mA', 'A')).toMatchObject({ ok: true, value: expect.closeTo(0.025, 9) });
    expect(parseAnswer('18 W', 'W')).toMatchObject({ ok: true, value: 18 });
    expect(parseAnswer('2 N', 'N')).toMatchObject({ ok: true, value: 2 });
    expect(parseAnswer('2 W', 'N')).toMatchObject({ ok: false, reason: 'wrong-unit' });
  });
});
