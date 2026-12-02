/** Makes sure the validators actually catch mistakes (a validator that passes everything is useless). */
import { describe, expect, it } from 'vitest';
import { Issues, validateConceptGraph, validateLesson, validateProblem } from './schema';

const goodProblem = {
  id: 'p1',
  prompt: 'A force of {F} N acts at {r} m. Find the torque.',
  params: { F: { min: 1, max: 10, step: 1 }, r: { min: 0.1, max: 0.5, step: 0.05 } },
  answer: 'F * r',
  unit: 'N*m',
  tolerance: 0.02,
  hints: ['What does torque measure?', 'Torque = force × lever arm.', 'Multiply F by r.'],
  solution: [{ math: '\\tau = F r', principle: 'definition of torque' }],
};

describe('schema validators', () => {
  it('accepts a good problem', () => {
    const i = new Issues();
    validateProblem(i, 'p', goodProblem);
    expect(i.list).toEqual([]);
  });

  it('catches too few hints, a step with no principle, and an unused parameter', () => {
    const i = new Issues();
    validateProblem(i, 'p', {
      ...goodProblem,
      prompt: 'A force of {F} N acts. Find the torque.',
      hints: ['one'],
      solution: [{ math: 'x' }],
    });
    const text = i.list.join('\n');
    expect(text).toMatch(/3 progressive hints/);
    expect(text).toMatch(/principle/);
    expect(text).toMatch(/"r" is never shown/);
  });

  it('rejects car analogies in lessons', () => {
    const i = new Issues();
    validateLesson(i, 'l', { analogy: 'It is like pressing the brake pedal in a car.' });
    expect(i.list.join('\n')).toMatch(/cars/);
  });

  it('finds prerequisite loops', () => {
    const i = new Issues();
    validateConceptGraph(i, [
      { id: 'a', track: 'M', term: 1, title: 'A', prerequisites: ['b'] },
      { id: 'b', track: 'M', term: 1, title: 'B', prerequisites: ['a'] },
    ]);
    expect(i.list.join('\n')).toMatch(/loop/);
  });
});
