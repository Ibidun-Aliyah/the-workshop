import { describe, expect, it } from 'vitest';
import { formatNaira, formatSI } from './units';

describe('formatNaira', () => {
  it('groups thousands', () => {
    expect(formatNaira(25000)).toBe('₦25,000');
    expect(formatNaira(1234567.5, 2)).toBe('₦1,234,567.50');
    expect(formatNaira(0)).toBe('₦0');
    expect(formatNaira(-1500)).toBe('−₦1,500');
  });
});

describe('formatSI', () => {
  it('chooses a sensible prefix', () => {
    expect(formatSI(0.0047, 'F')).toBe('4.7 mF');
    expect(formatSI(12000, 'Ω')).toBe('12 kΩ');
    expect(formatSI(3.3, 'V')).toBe('3.3 V');
    expect(formatSI(0.000022, 'A')).toBe('22 µA');
    expect(formatSI(0, 'W')).toBe('0 W');
  });
});
