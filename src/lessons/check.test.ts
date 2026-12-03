import { describe, expect, it } from 'vitest';
import type { Problem } from '@/content/schema';
import { checkAnswer, fillTemplate, generateParams, parseAnswer } from './check';

const torque: Problem = {
  id: 't',
  prompt: 'A force of {F} N acts {r} m from the pivot. Find the torque.',
  params: { F: { min: 2, max: 10, step: 1 }, r: { min: 0.1, max: 0.5, step: 0.05 } },
  answer: 'F * r',
  unit: 'N m',
  tolerance: 0.02,
  hints: ['a', 'b', 'c'],
  solution: [{ math: '\\tau = F r', principle: 'definition of torque' }],
  commonMistakes: [{ answer: 'F / r', explanation: 'You divided instead of multiplying.' }],
};

const reach: Problem = {
  ...torque,
  prompt: 'x = {L1}',
  params: { L1: { min: 0.1, max: 0.15, step: 0.01 } },
  answer: 'L1 + 0.1',
  unit: 'm',
  commonMistakes: [],
};

const angle: Problem = { ...reach, answer: '45', unit: 'deg', absTolerance: 0.5 };

describe('generateParams', () => {
  it('is repeatable for the same seed and stays on the step grid', () => {
    const a = generateParams(torque, 42);
    expect(generateParams(torque, 42)).toEqual(a);
    expect(Number.isInteger(a.F)).toBe(true);
    expect(a.F).toBeGreaterThanOrEqual(2);
    expect(a.F).toBeLessThanOrEqual(10);
    expect(Math.round(a.r / 0.05) * 0.05).toBeCloseTo(a.r, 12);
  });
  it('different seeds give different numbers (usually)', () => {
    const seen = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(generateParams(torque, i))));
    expect(seen.size).toBeGreaterThan(10);
  });
});

describe('fillTemplate', () => {
  it('fills parameters and expressions in text', () => {
    expect(fillTemplate('F = {F} N, τ = [[F*r:2]]', { F: 4, r: 0.25 })).toBe('F = 4 N, τ = 1.00');
  });
  it('in maths, never touches KaTeX braces — even when a name matches (the \\text{Wh} bug)', () => {
    expect(fillTemplate('E = [[Wh:0]]\\ \\text{Wh},\\ \\dfrac{P}{V}', { Wh: 1200, P: 150 }, { math: true })).toBe('E = 1200\\ \\text{Wh},\\ \\dfrac{P}{V}');
  });
  it('removes floating-point noise', () => {
    expect(fillTemplate('[[0.1+0.2]]', {})).toBe('0.3');
  });
});

describe('parseAnswer', () => {
  it('accepts any length unit and converts', () => {
    expect(parseAnswer('15 cm', 'm')).toEqual({ ok: true, value: 0.15 });
    expect(parseAnswer('0.15m', 'm')).toEqual({ ok: true, value: 0.15 });
    expect(parseAnswer('150 mm', 'm')).toMatchObject({ ok: true });
  });
  it('understands N·m, Nm, ° and radians', () => {
    expect(parseAnswer('1.2 Nm', 'N m')).toMatchObject({ ok: true, value: expect.closeTo(1.2, 9) });
    expect(parseAnswer('1.2 N·m', 'N m')).toMatchObject({ ok: true, value: expect.closeTo(1.2, 9) });
    expect(parseAnswer('45°', 'deg')).toMatchObject({ ok: true, value: expect.closeTo(45, 9) });
    expect(parseAnswer('0.785398 rad', 'deg')).toMatchObject({ ok: true, value: expect.closeTo(45, 4) });
  });
  it('asks for a unit when it is missing, and rejects the wrong kind of unit', () => {
    expect(parseAnswer('0.15', 'm')).toMatchObject({ ok: false, reason: 'missing-unit' });
    expect(parseAnswer('0.15 V', 'm')).toMatchObject({ ok: false, reason: 'wrong-unit' });
    expect(parseAnswer('', 'm')).toMatchObject({ ok: false, reason: 'empty' });
    expect(parseAnswer('abc +', 'm')).toMatchObject({ ok: false });
  });
  it('unitless answers take a plain number', () => {
    expect(parseAnswer('0.1875', '')).toEqual({ ok: true, value: 0.1875 });
    expect(parseAnswer('0.2 m', '')).toMatchObject({ ok: false, reason: 'unexpected-unit' });
  });
});

describe('checkAnswer', () => {
  const p = { F: 4, r: 0.25 }; // torque = 1 N·m
  it('accepts answers within tolerance', () => {
    expect(checkAnswer(torque, p, '1 N m').status).toBe('correct');
    expect(checkAnswer(torque, p, '1.015 Nm').status).toBe('correct'); // 1.5% off
    expect(checkAnswer(torque, p, '1.05 Nm').status).toBe('wrong'); // 5% off
  });
  it('spots author-listed mistakes', () => {
    const r = checkAnswer(torque, p, '16 N m'); // F / r = 16
    expect(r).toMatchObject({ status: 'wrong', diagnosis: 'You divided instead of multiplying.' });
  });
  it('spots a sign error, a cm/m mix-up, and radians-for-degrees', () => {
    expect(checkAnswer(torque, p, '-1 N m')).toMatchObject({ diagnosis: expect.stringMatching(/sign/) });
    // expected 0.22 m; she computed in cm but wrote m
    expect(checkAnswer(reach, { L1: 0.12 }, '22 m')).toMatchObject({ diagnosis: expect.stringMatching(/100 times too big/) });
    expect(checkAnswer(angle, { L1: 0.12 }, '0.785 deg')).toMatchObject({ diagnosis: expect.stringMatching(/radians/) });
  });
  it('uses the absolute tolerance for angles', () => {
    expect(checkAnswer(angle, { L1: 0.12 }, '45.4°').status).toBe('correct');
    expect(checkAnswer(angle, { L1: 0.12 }, '46°').status).toBe('wrong');
  });
  it('invalid input is not counted as a wrong attempt', () => {
    expect(checkAnswer(torque, p, '1').status).toBe('invalid');
  });
});
