import { describe, expect, it } from 'vitest';
import { coefficients, derivativeTex, numericRoots, parseLine, polyDegree, similarProblem, solveEquation } from './analyze';

describe('Math Studio parsing', () => {
  it('recognises functions, equations and constants', () => {
    expect(parseLine('y = a*sin(b*x)')).toMatchObject({ kind: 'function', expr: 'a*sin(b*x)', params: ['a', 'b'] });
    expect(parseLine('f(x) = x^2 - 4')).toMatchObject({ kind: 'function', params: [] });
    expect(parseLine('x^2 + k')).toMatchObject({ kind: 'function', params: ['k'] });
    expect(parseLine('2*x + 3 = 11')).toMatchObject({ kind: 'equation', params: [] });
    expect(parseLine('2x + 3 = 11')).toMatchObject({ kind: 'equation' }); // implicit multiplication
    expect(parseLine('x = = 2').kind).toBe('error');
  });
});

describe('Math Studio solving (hand-checked)', () => {
  it('linear: 2x + 3 = 11 → x = 4', () => {
    const p = parseLine('2*x + 3 = 11');
    if (p.kind !== 'equation') throw new Error();
    const s = solveEquation(p, {});
    expect(s.method).toBe('linear');
    expect(s.roots).toEqual([4]);
    expect(s.steps.every((st) => st.principle.length > 0)).toBe(true);
  });

  it('quadratic: x² − 5x + 6 = 0 → 2 and 3; Δ = 1', () => {
    const p = parseLine('x^2 - 5x + 6 = 0');
    if (p.kind !== 'equation') throw new Error();
    expect(coefficients(p.expr, {})).toEqual({ a: 1, b: -5, c: 6 });
    const s = solveEquation(p, {});
    expect(s.method).toBe('quadratic');
    expect(s.roots).toEqual([2, 3]);
    expect(s.steps.some((st) => st.math.includes('= 1'))).toBe(true);
  });

  it('quadratic with no real roots: x² + 1 = 0', () => {
    const p = parseLine('x^2 + 1 = 0');
    if (p.kind !== 'equation') throw new Error();
    expect(solveEquation(p, {}).roots).toEqual([]);
  });

  it('constants from sliders are used: a·x = 10 with a = 4 → 2.5', () => {
    const p = parseLine('a*x = 10');
    if (p.kind !== 'equation') throw new Error();
    expect(solveEquation(p, { a: 4 }).roots).toEqual([2.5]);
  });

  it('non-polynomial: cos(x) = x is solved numerically (≈ 0.739085)', () => {
    const p = parseLine('cos(x) = x');
    if (p.kind !== 'equation') throw new Error();
    const s = solveEquation(p, {});
    expect(s.method).toBe('numerical');
    expect(s.roots[0]).toBeCloseTo(0.739085, 5);
  });

  it('numeric roots ignore the jumps of tan(x)', () => {
    const roots = numericRoots('tan(x)', {}, -2, 2);
    expect(roots).toHaveLength(1);
    expect(roots[0]).toBeCloseTo(0, 9);
  });

  it('degree detection', () => {
    expect(polyDegree('3', {})).toBe(0);
    expect(polyDegree('2x + 1', {})).toBe(1);
    expect(polyDegree('x^2 - 1', {})).toBe(2);
    expect(polyDegree('x^3', {})).toBeNull();
    expect(polyDegree('sin(x)', {})).toBeNull();
  });

  it('derivative of x² is 2x', () => {
    expect(derivativeTex('x^2')?.replace(/\s/g, '')).toMatch(/2\\cdotx|2x/);
  });

  it('practice problems are solvable and have whole-number answers', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (const m of ['linear', 'quadratic'] as const) {
        const p = parseLine(similarProblem(m, seed));
        if (p.kind !== 'equation') throw new Error(similarProblem(m, seed));
        const s = solveEquation(p, {});
        expect(s.method).toBe(m);
        expect(s.roots.length).toBeGreaterThan(0);
        for (const r of s.roots) expect(Number.isInteger(r)).toBe(true);
      }
    }
  });
});
