/**
 * ANSWER CHECKING for "Your turn" problems.
 *
 * - Each problem has parameter ranges; we pick fresh numbers per attempt set
 *   (a seeded random generator, so the same seed always gives the same numbers
 *   — that's how numbers survive a reload or power cut).
 * - The learner types a number WITH its unit ("15 cm", "0.15 m", "63.4°").
 *   mathjs parses it and converts to the answer's unit, so any correct unit works.
 * - Wrong answers are treated as data: we look for common mistakes (wrong sign,
 *   cm/m mix-up, radians instead of degrees, author-listed mistakes) and say so.
 *
 * This file imports mathjs (big), so only lesson pages import it.
 */
import { all, create, type EvalFunction, type MathJsInstance, type Unit } from 'mathjs';
import type { Problem } from '@/content/schema';

export const math: MathJsInstance = create(all);

// ---------- Random numbers ----------

/** Small seeded random generator (mulberry32). Same seed → same sequence. */
export function makeRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const decimalsOf = (step: number) => {
  const s = String(step);
  return s.includes('.') ? s.split('.')[1].length : 0;
};

/** Picks a value for every parameter, on its step grid (e.g. 0.08, 0.09, … 0.15). */
export function generateParams(problem: Problem, seed: number): Record<string, number> {
  const rng = makeRng(seed);
  const out: Record<string, number> = {};
  for (const [name, r] of Object.entries(problem.params)) {
    const count = Math.floor((r.max - r.min) / r.step + 1e-9) + 1;
    const i = Math.floor(rng() * count);
    out[name] = Number((r.min + i * r.step).toFixed(decimalsOf(r.step)));
  }
  return out;
}

// ---------- Templates ----------

const compiled = new Map<string, EvalFunction>();
/** Evaluates a mathjs expression with the given variables (compiled once, then cached). */
export function evalExpr(expr: string, scope: Record<string, number>): number {
  let fn = compiled.get(expr);
  if (!fn) {
    fn = math.compile(expr);
    compiled.set(expr, fn);
  }
  const v = fn.evaluate({ ...scope });
  return typeof v === 'number' ? v : Number(v);
}

/** Tidy number for display: no float noise like 0.30000000000000004. */
export function fmt(v: number, dp?: number): string {
  if (!Number.isFinite(v)) return '—';
  if (dp !== undefined) return v.toFixed(dp);
  return String(Number(v.toPrecision(6)));
}

/**
 * Fills a template.
 *   [[expr]]     → value of any expression, e.g. [[L1*cos(t1*pi/180)]]
 *   [[expr:3]]   → same, rounded to 3 decimal places
 *   {name}       → value of a parameter — ONLY in plain text (prompts, hints, notes).
 * In KaTeX maths (`math: true`) braces belong to KaTeX (\text{Wh}, \frac{a}{b}),
 * so {name} is never touched there: use [[name]] inside equations.
 */
export function fillTemplate(text: string, scope: Record<string, number>, opts: { math?: boolean } = {}): string {
  const out = text.replace(/\[\[(.+?)(?::(\d+))?\]\]/g, (_m, expr: string, dp?: string) => {
    try {
      return fmt(evalExpr(expr, scope), dp === undefined ? undefined : Number(dp));
    } catch {
      return '⚠ERR';
    }
  });
  if (opts.math) return out;
  return out.replace(/\{([A-Za-z_]\w*)\}/g, (m, name: string) => (name in scope ? fmt(scope[name]) : m));
}

// ---------- Units ----------

/** How a unit is shown to the learner. */
export function displayUnit(unit: string): string {
  const map: Record<string, string> = { deg: '°', 'N m': 'N·m', 'N*m': 'N·m', ohm: 'Ω', 'm^2': 'm²' };
  return map[unit] ?? unit;
}

/** Turns friendly typing into something mathjs understands. */
export function normaliseInput(raw: string): string {
  return raw
    .trim()
    .replace(/(\d),(?=\d{3}\b)/g, '$1') // 1,200 → 1200
    .replace(/[−–]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/°/g, ' deg')
    .replace(/Ω/g, 'ohm')
    .replace(/µ/g, 'u')
    .replace(/\bNm\b/g, 'N m')
    .replace(/(\d|\s)mins?\b/g, '$1 minute') // "min" is a function name in mathjs
    .replace(/(\d|\s)hrs?\b/g, '$1 hour')
    .replace(/²/g, '^2');
}

const unitCache = new Map<string, Unit>();
function targetUnit(unit: string): Unit {
  let u = unitCache.get(unit);
  if (!u) {
    u = math.evaluate(`1 ${unit}`) as Unit;
    unitCache.set(unit, u);
  }
  return u;
}

export type Parsed =
  | { ok: true; value: number }
  | { ok: false; reason: 'empty' | 'syntax' | 'missing-unit' | 'wrong-unit' | 'unexpected-unit'; message: string };

/** Reads what she typed and converts it into the answer's unit. */
export function parseAnswer(raw: string, unit: string): Parsed {
  const text = normaliseInput(raw);
  if (!text) return { ok: false, reason: 'empty', message: 'Type your answer first.' };
  let v: unknown;
  try {
    v = math.evaluate(text);
  } catch {
    return { ok: false, reason: 'syntax', message: `I couldn't read "${raw}". Try something like 0.13 m or 63.4°.` };
  }
  const isUnit = math.typeOf(v) === 'Unit';
  if (!unit) {
    if (isUnit) return { ok: false, reason: 'unexpected-unit', message: 'This answer has no unit — just type the number.' };
    if (typeof v !== 'number' || !Number.isFinite(v)) return { ok: false, reason: 'syntax', message: 'Type a single number.' };
    return { ok: true, value: v };
  }
  if (!isUnit) {
    return {
      ok: false,
      reason: 'missing-unit',
      message: `Add the unit, e.g. "${typeof v === 'number' ? fmt(v) : '…'} ${displayUnit(unit)}". Engineers always write units!`,
    };
  }
  const u = v as Unit;
  const target = targetUnit(unit);
  if (!u.equalBase(target)) {
    return {
      ok: false,
      reason: 'wrong-unit',
      message: `That unit doesn't measure the right thing. This answer needs a unit like ${displayUnit(unit)}.`,
    };
  }
  return { ok: true, value: u.toNumber(unit) };
}

// ---------- Checking ----------

export function withinTolerance(value: number, expected: number, tol: number, absTol = 0): boolean {
  return Math.abs(value - expected) <= Math.max(tol * Math.abs(expected), absTol);
}

export function computeAnswer(problem: Problem, params: Record<string, number>): number {
  return evalExpr(problem.answer, params);
}

export type CheckResult =
  | { status: 'invalid'; message: string }
  | { status: 'correct'; value: number; expected: number }
  | { status: 'wrong'; value: number; expected: number; diagnosis?: string };

/** Checks one attempt. Never reveals the expected value in its message. */
export function checkAnswer(problem: Problem, params: Record<string, number>, input: string): CheckResult {
  const parsed = parseAnswer(input, problem.unit);
  if (!parsed.ok) return { status: 'invalid', message: parsed.message };
  const value = parsed.value;
  const expected = computeAnswer(problem, params);
  const tol = problem.tolerance;
  const absTol = problem.absTolerance ?? 0;
  if (withinTolerance(value, expected, tol, absTol)) return { status: 'correct', value, expected };
  return { status: 'wrong', value, expected, diagnosis: diagnose(problem, params, value, expected) };
}

/** Looks for a recognisable mistake behind a wrong answer. */
export function diagnose(problem: Problem, params: Record<string, number>, value: number, expected: number): string | undefined {
  const tol = Math.max(problem.tolerance, 0.02);
  const absTol = problem.absTolerance ?? 0;
  for (const m of problem.commonMistakes ?? []) {
    try {
      if (withinTolerance(value, evalExpr(m.answer, params), tol, absTol)) return m.explanation;
    } catch {
      /* ignore a broken mistake expression */
    }
  }
  if (expected !== 0 && withinTolerance(value, -expected, tol, absTol))
    return 'The size is right but the sign is wrong. Check which direction is positive.';
  if (problem.unit === 'deg' && withinTolerance(value, (expected * Math.PI) / 180, tol))
    return 'That looks like the answer in radians. Convert: degrees = radians × 180/π.';
  if (expected !== 0 && value !== 0) {
    const ratio = value / expected;
    for (const k of [10, 100, 1000])
      if (withinTolerance(ratio, k, 0.03) || withinTolerance(ratio, 1 / k, 0.03))
        return `Your answer is ${ratio > 1 ? k : `1/${k}`} times too ${ratio > 1 ? 'big' : 'small'} — check a unit conversion (cm, mm or m?).`;
  }
  return undefined;
}
