/**
 * MATH STUDIO ENGINE (pure functions, tested in analyze.test.ts).
 *
 * Understands, one line at a time:
 *   y = 2*x + 1          → a function to plot (also "f(x) = …" or just "x^2 - 4")
 *   2*x + 3 = 11         → an equation to solve for x
 * Any other letters (a, b, k, …) are constants and become sliders.
 * Linear and quadratic equations get exact step-by-step solutions;
 * anything else is solved numerically (bisection), and says so.
 */
import { math } from '@/lessons/check';
import type { SolutionStep } from '@/content/schema';

const KNOWN = new Set(['x', 'pi', 'e', 'i', 'Infinity', 'NaN', 'true', 'false']);

export type Parsed =
  | { kind: 'function'; text: string; expr: string; params: string[] }
  | { kind: 'equation'; text: string; lhs: string; rhs: string; expr: string; params: string[] }
  | { kind: 'error'; text: string; message: string };

/** Names of constants (symbols that aren't x or built-in). */
export function paramsOf(expr: string): string[] {
  const node = math.parse(expr);
  const names = new Set<string>();
  node.traverse((n, path, parent) => {
    if (n.type === 'SymbolNode') {
      const name = (n as unknown as { name: string }).name;
      // skip function names like sin in sin(x)
      if (parent?.type === 'FunctionNode' && path === 'fn') return;
      if (!KNOWN.has(name) && !(name in math)) names.add(name);
    }
  });
  return [...names].sort();
}

export function parseLine(raw: string): Parsed {
  const text = raw.trim();
  try {
    const cleaned = text.replace(/×/g, '*').replace(/−/g, '-').replace(/²/g, '^2').replace(/³/g, '^3');
    const parts = cleaned.split('=');
    if (parts.length > 2) return { kind: 'error', text, message: 'Use at most one "=".' };
    if (parts.length === 1) {
      math.parse(cleaned);
      return { kind: 'function', text, expr: cleaned, params: paramsOf(cleaned) };
    }
    const [l, r] = parts.map((s) => s.trim());
    if (/^(y|f\s*\(\s*x\s*\))$/.test(l)) return { kind: 'function', text, expr: r, params: paramsOf(r) };
    if (/^(y|f\s*\(\s*x\s*\))$/.test(r)) return { kind: 'function', text, expr: l, params: paramsOf(l) };
    const expr = `(${l}) - (${r})`;
    math.parse(expr);
    return { kind: 'equation', text, lhs: l, rhs: r, expr, params: paramsOf(expr) };
  } catch (e) {
    return { kind: 'error', text, message: `I couldn't read this line: ${(e as Error).message}` };
  }
}

/** Evaluate an expression of x with constants; returns NaN for complex/invalid values. */
export function evalAt(expr: string, x: number, scope: Record<string, number>): number {
  try {
    const v = math.evaluate(expr, { ...scope, x });
    return typeof v === 'number' && Number.isFinite(v) ? v : NaN;
  } catch {
    return NaN;
  }
}

/** Samples for plotting. Breaks the line (NaN) where the function jumps (e.g. tan, 1/x). */
export function sample(expr: string, scope: Record<string, number>, x0: number, x1: number, n = 400): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    pts.push([x, evalAt(expr, x, scope)]);
  }
  return pts;
}

/** Polynomial degree in x (0, 1, 2) if it is one, else null — found by checking derivatives. */
export function polyDegree(expr: string, scope: Record<string, number>): 0 | 1 | 2 | null {
  try {
    const d1 = math.derivative(expr, 'x');
    const d2 = math.derivative(d1, 'x');
    const d3 = math.derivative(d2, 'x');
    const probe = [-2.3, 0.7, 3.1];
    const zero = (node: math.MathNode) => probe.every((x) => Math.abs(Number(node.evaluate({ ...scope, x }))) < 1e-9);
    if (zero(d1)) return 0;
    if (zero(d2)) return 1;
    if (zero(d3)) return 2;
    return null;
  } catch {
    return null;
  }
}

/** Coefficients of a·x² + b·x + c (works for degree ≤ 2). */
export function coefficients(expr: string, scope: Record<string, number>) {
  const f = (x: number) => evalAt(expr, x, scope);
  const c = f(0);
  const fp = f(1);
  const fm = f(-1);
  const a = (fp + fm - 2 * c) / 2;
  const b = (fp - fm) / 2;
  return { a: clean(a), b: clean(b), c: clean(c) };
}

const clean = (v: number) => (Math.abs(v) < 1e-12 ? 0 : Number(v.toPrecision(12)));
const fmt = (v: number) => String(Number(v.toPrecision(6)));
const tex = (expr: string) => {
  try {
    return math.parse(expr).toTex({ parenthesis: 'auto', implicit: 'hide' });
  } catch {
    return expr;
  }
};

/** Real roots of f(x) = 0 in [x0, x1] by sign changes + bisection. */
export function numericRoots(expr: string, scope: Record<string, number>, x0 = -50, x1 = 50, n = 2000): number[] {
  const roots: number[] = [];
  let prevX = x0;
  let prevY = evalAt(expr, x0, scope);
  for (let i = 1; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const y = evalAt(expr, x, scope);
    if (prevY === 0) roots.push(prevX);
    else if (Number.isFinite(prevY) && Number.isFinite(y) && prevY * y < 0) {
      let lo = prevX;
      let hi = x;
      let flo = prevY;
      for (let k = 0; k < 80; k++) {
        const mid = (lo + hi) / 2;
        const fm = evalAt(expr, mid, scope);
        if (flo * fm <= 0) hi = mid;
        else {
          lo = mid;
          flo = fm;
        }
      }
      const r = (lo + hi) / 2;
      // a real root, not a jump through infinity (like tan x)
      if (Math.abs(evalAt(expr, r, scope)) < 1e-6) roots.push(clean(r));
    }
    prevX = x;
    prevY = y;
  }
  return [...new Set(roots.map((r) => Number(r.toPrecision(10))))];
}

export interface Solution {
  method: 'linear' | 'quadratic' | 'numerical' | 'none';
  roots: number[];
  steps: SolutionStep[];
}

/** Solves an equation step by step, with the principle used at each step. */
export function solveEquation(p: Extract<Parsed, { kind: 'equation' }>, scope: Record<string, number>): Solution {
  const steps: SolutionStep[] = [];
  const withNums = (s: string) =>
    Object.keys(scope).length ? `${s}\\quad(${Object.entries(scope).map(([k, v]) => `${k}=${fmt(v)}`).join(',\\ ')})` : s;
  steps.push({ math: withNums(`${tex(p.lhs)} = ${tex(p.rhs)}`), principle: 'the equation, with your constants' });
  steps.push({ math: `${tex(p.lhs)} - \\left(${tex(p.rhs)}\\right) = 0`, principle: 'subtract the right side from both sides' });
  const deg = polyDegree(p.expr, scope);
  const { a, b, c } = coefficients(p.expr, scope);

  if (deg === 0) {
    steps.push({ math: `${fmt(c)} = 0`, principle: 'x cancels out completely' });
    return {
      method: 'none',
      roots: [],
      steps: [...steps, { math: c === 0 ? '\\text{true for every } x' : '\\text{never true: no solution}', principle: c === 0 ? 'an identity' : 'a contradiction' }],
    };
  }
  if (deg === 1) {
    const x = -c / b;
    steps.push({ math: `${fmt(b)}x + ${fmt(c)} = 0`, principle: 'collect like terms (form bx + c = 0)' });
    steps.push({ math: `${fmt(b)}x = ${fmt(-c)}`, principle: `subtract ${fmt(c)} from both sides` });
    steps.push({ math: `x = \\dfrac{${fmt(-c)}}{${fmt(b)}} = ${fmt(x)}`, principle: `divide both sides by ${fmt(b)}` });
    return { method: 'linear', roots: [clean(x)], steps };
  }
  if (deg === 2) {
    const D = b * b - 4 * a * c;
    steps.push({ math: `${fmt(a)}x^2 + ${fmt(b)}x + ${fmt(c)} = 0`, principle: 'collect like terms (form ax² + bx + c = 0)' });
    steps.push({ math: `\\Delta = b^2 - 4ac = (${fmt(b)})^2 - 4(${fmt(a)})(${fmt(c)}) = ${fmt(D)}`, principle: 'discriminant: tells how many real roots' });
    if (D < 0) {
      steps.push({ math: '\\Delta < 0 \\Rightarrow \\text{no real roots}', principle: 'square root of a negative number is not real', note: 'The curve never crosses the x-axis. (Complex roots exist — Term 2!)' });
      return { method: 'quadratic', roots: [], steps };
    }
    const r1 = (-b - Math.sqrt(D)) / (2 * a);
    const r2 = (-b + Math.sqrt(D)) / (2 * a);
    steps.push({ math: `x = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a} = \\dfrac{${fmt(-b)} \\pm \\sqrt{${fmt(D)}}}{${fmt(2 * a)}}`, principle: 'quadratic formula' });
    steps.push({ math: D === 0 ? `x = ${fmt(r1)}` : `x_1 = ${fmt(r1)},\\quad x_2 = ${fmt(r2)}`, principle: D === 0 ? 'Δ = 0: one repeated root' : 'the two roots' });
    return { method: 'quadratic', roots: D === 0 ? [clean(r1)] : [clean(r1), clean(r2)].sort((u, v) => u - v), steps };
  }
  const roots = numericRoots(p.expr, scope);
  steps.push({
    math: roots.length ? roots.map((r, i) => `x_{${i + 1}} \\approx ${fmt(r)}`).join(',\\ ') : '\\text{no real roots found between } -50 \\text{ and } 50',
    principle: 'numerical method: bisection (repeatedly halving an interval where the sign changes)',
    note: 'This equation isn’t linear or quadratic, so there’s no simple formula: the computer homes in on where the curve crosses zero.',
  });
  return { method: 'numerical', roots, steps };
}

/** dy/dx for a function, as KaTeX (symbolic). */
export function derivativeTex(expr: string): string | null {
  try {
    return math.simplify(math.derivative(expr, 'x')).toTex({ parenthesis: 'auto', implicit: 'hide' });
  } catch {
    return null;
  }
}

export { tex as toTex };

/** A similar practice equation with fresh numbers (linear or quadratic). */
export function similarProblem(method: 'linear' | 'quadratic', seed: number): string {
  const r = (n: number) => ((seed * 9301 + n * 49297) % 233280) / 233280;
  const int = (n: number, lo: number, hi: number) => lo + Math.floor(r(n) * (hi - lo + 1));
  if (method === 'linear') {
    const a = int(1, 2, 9);
    const x = int(2, -6, 9);
    const b = int(3, 1, 15);
    return `${a}*x + ${b} = ${a * x + b}`;
  }
  const p = int(4, -6, 6);
  let q = int(5, -6, 6);
  if (q === p) q += 1;
  // (x - p)(x - q) = x² − (p+q)x + pq
  const B = -(p + q);
  const C = p * q;
  return `x^2 ${B < 0 ? '-' : '+'} ${Math.abs(B)}*x ${C < 0 ? '-' : '+'} ${Math.abs(C)} = 0`;
}
