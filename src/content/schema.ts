/**
 * CONTENT SCHEMA
 * ---------------
 * Every lesson, problem, explainer, project, badge and engineer card lives in
 * JSON files under /content. This file describes the exact shape those files
 * must have, plus small hand-written validators (no extra library needed).
 *
 * Why validate? A typo in a lesson file (say, a missing hint) should fail a
 * test on the computer, not confuse the learner inside the app.
 *
 * Adding a new lesson = adding a JSON file. No app code changes needed.
 */

// ---------- Shared building blocks ----------

/** The seven parallel tracks. */
export type TrackId = 'M' | 'K' | 'E' | 'C' | 'S' | 'F' | 'T';
export const TRACK_IDS: TrackId[] = ['M', 'K', 'E', 'C', 'S', 'F', 'T'];

export interface Track {
  id: TrackId;
  name: string;
  short: string;
  /** Term the track starts in (1–4). */
  startsTerm: 1 | 2 | 3 | 4;
  color: string;
}

/** A video suggestion. We never invent URLs: we store a search, and an optional pasted link. */
export interface VideoRef {
  channel: string;
  topic: string;
  searchQuery: string;
  /** Filled in later only if the learner pastes a real link. */
  url?: string;
}

/** One step of a worked solution: the maths, then the principle in brackets. */
export interface SolutionStep {
  /** KaTeX string, e.g. "\\cos\\theta_2 = 0". */
  math: string;
  /** Principle used, shown in brackets, e.g. "law of cosines". */
  principle: string;
  /** Optional plain-English note. */
  note?: string;
}

/**
 * An auto-checked problem. Numbers are randomised per attempt.
 * `params` gives ranges; `answer` is a mathjs expression using those names.
 */
export interface Problem {
  id: string;
  /**
   * Prompt text. Templates work here and in hints and solution steps:
   *   {name}     → parameter value, e.g. "L1 = {L1} m"
   *   [[expr:3]] → any mathjs expression of the parameters, rounded to 3 d.p.
   */
  prompt: string;
  params: Record<string, { min: number; max: number; step: number; unit?: string }>;
  /** mathjs expression for the correct answer, in the answer unit. */
  answer: string;
  /** SI unit the learner must type, e.g. "N*m". Empty string for unitless. */
  unit: string;
  /** Relative tolerance (0.02 = 2%). */
  tolerance: number;
  /** Optional absolute tolerance in the answer unit (useful near zero, or for angles: 0.5°). */
  absTolerance?: number;
  /** Progressive hints: vague → specific. At least 3. */
  hints: string[];
  /** Full solution, revealed after 3 wrong tries or "Show me". */
  solution: SolutionStep[];
  /** Explanations for common wrong answers (offline tutor). */
  commonMistakes?: { answer: string; explanation: string }[];
}

/** One scene of an app-made animated explainer. */
export interface ExplainerScene {
  id: string;
  /** Name of a scene component registered in src/explainers (e.g. "two-link-arm-sweep"). */
  visual: string;
  /** Visual settings passed to the scene component. */
  props?: Record<string, unknown>;
  caption: string;
  /** Text read aloud by the browser's free text-to-speech. Defaults to caption. */
  narration?: string;
  durationSec: number;
  /** Pre-written answers for "Ask about this" when offline. */
  faq: { q: string; a: string }[];
}

export interface Explainer {
  id: string;
  title: string;
  scenes: ExplainerScene[];
}

export interface QuizQuestion {
  id: string;
  question: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
}

/** A lesson follows the 9-part template from the plan. */
export interface Lesson {
  id: string;
  track: TrackId;
  term: 1 | 2 | 3 | 4;
  title: string;
  /** Concept ids that must be done first. */
  prerequisites: string[];
  /** Current-semester course ids this lesson helps with (see content/courses). */
  courses?: string[];
  estimatedMinutes: number;
  hook: string;
  /** Everyday analogy (no car analogies; see CLAUDE.md). */
  analogy: string;
  /** Name of an interactive widget component registered in src/widgets. */
  widget: { component: string; props?: Record<string, unknown> };
  /** Step-by-step maths with principles in brackets. */
  mathSteps: SolutionStep[];
  workedExample: { prompt: string; steps: SolutionStep[]; answer: string };
  yourTurn: Problem[];
  realWorld: { robotics: string; power: string; motorsport: string };
  explainerId: string;
  videos: VideoRef[];
  quiz: QuizQuestion[];
}

/** A node on the Skill Map. */
export interface Concept {
  id: string;
  track: TrackId;
  term: 1 | 2 | 3 | 4;
  title: string;
  prerequisites: string[];
  /** Lesson that teaches it (may be missing while content is being written). */
  lessonId?: string;
}

export interface Course {
  id: string;
  title: string;
  /** Tracks this course overlaps with. */
  tracks: TrackId[];
  /** Concept ids that help with this course. */
  concepts: string[];
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  /** What has to happen to earn it (machine-readable rule, read by the gamification engine). */
  rule: string;
}

export interface EngineerCard {
  id: string;
  name: string;
  years?: string;
  field: string;
  /** Short, fact-checked statements only. If unsure, leave it out. */
  facts: string[];
  /** Where each fact can be checked. */
  sources: string[];
  unlockLevel: number;
}

export interface ScheduleStyle {
  id: string;
  name: string;
  tagline: string;
  description: string;
  bestFor: string[];
}

export interface ScheduleQuestion {
  id: string;
  question: string;
  options: { label: string; scores: Record<string, number> }[];
}

// ---------- Validators ----------

/** Collects problems with a content file instead of stopping at the first one. */
export class Issues {
  list: string[] = [];
  add(where: string, msg: string) {
    this.list.push(`${where}: ${msg}`);
  }
}

const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function need(issues: Issues, where: string, obj: Record<string, unknown>, keys: string[]) {
  for (const k of keys) if (!isStr(obj[k])) issues.add(where, `missing text field "${k}"`);
}

/** Words that suggest a car analogy slipped into an analogy field. */
export const CAR_WORDS = /\b(car|cars|steering wheel|gearbox|clutch|accelerator|brake pedal|engine)\b/i;

export function validateSteps(issues: Issues, where: string, steps: unknown) {
  if (!Array.isArray(steps) || steps.length === 0) {
    issues.add(where, 'needs at least one step');
    return;
  }
  steps.forEach((s, i) => {
    if (!isObj(s)) return issues.add(`${where}[${i}]`, 'step must be an object');
    need(issues, `${where}[${i}]`, s, ['math', 'principle']);
  });
}

export function validateProblem(issues: Issues, where: string, p: unknown) {
  if (!isObj(p)) return issues.add(where, 'problem must be an object');
  need(issues, where, p, ['id', 'prompt', 'answer']);
  if (typeof p.unit !== 'string') issues.add(where, 'unit must be a string ("" if unitless)');
  if (!isNum(p.tolerance) || p.tolerance <= 0 || p.tolerance > 0.2)
    issues.add(where, 'tolerance must be between 0 and 0.2');
  if (p.absTolerance !== undefined && (!isNum(p.absTolerance) || p.absTolerance < 0))
    issues.add(where, 'absTolerance must be a positive number');
  if (!Array.isArray(p.hints) || p.hints.length < 3 || !p.hints.every(isStr))
    issues.add(where, 'needs at least 3 progressive hints');
  if (!isObj(p.params)) issues.add(where, 'params must be an object');
  else
    for (const [name, r] of Object.entries(p.params)) {
      if (!isObj(r) || !isNum(r.min) || !isNum(r.max) || !isNum(r.step) || r.min > r.max || r.step <= 0)
        issues.add(where, `param "${name}" needs min ≤ max and step > 0`);
      if (isStr(p.prompt) && !p.prompt.includes(`{${name}}`))
        issues.add(where, `param "${name}" is never shown in the prompt`);
    }
  validateSteps(issues, `${where}.solution`, p.solution);
}

export function validateExplainer(issues: Issues, where: string, e: unknown) {
  if (!isObj(e)) return issues.add(where, 'explainer must be an object');
  need(issues, where, e, ['id', 'title']);
  if (!Array.isArray(e.scenes) || e.scenes.length === 0) return issues.add(where, 'needs scenes');
  e.scenes.forEach((s, i) => {
    const w = `${where}.scenes[${i}]`;
    if (!isObj(s)) return issues.add(w, 'scene must be an object');
    need(issues, w, s, ['id', 'visual', 'caption']);
    if (!isNum(s.durationSec) || s.durationSec <= 0) issues.add(w, 'durationSec must be > 0');
    if (!Array.isArray(s.faq) || s.faq.length === 0) issues.add(w, 'needs at least one offline FAQ');
  });
}

export function validateLesson(issues: Issues, where: string, l: unknown) {
  if (!isObj(l)) return issues.add(where, 'lesson must be an object');
  need(issues, where, l, ['id', 'title', 'hook', 'analogy', 'explainerId']);
  if (!TRACK_IDS.includes(l.track as TrackId)) issues.add(where, `unknown track "${String(l.track)}"`);
  if (isStr(l.analogy) && CAR_WORDS.test(l.analogy))
    issues.add(where, 'analogy mentions cars — use everyday, non-car analogies');
  if (!Array.isArray(l.prerequisites)) issues.add(where, 'prerequisites must be a list');
  validateSteps(issues, `${where}.mathSteps`, l.mathSteps);
  if (!isObj(l.workedExample)) issues.add(where, 'missing workedExample');
  else validateSteps(issues, `${where}.workedExample.steps`, l.workedExample.steps);
  if (!Array.isArray(l.yourTurn) || l.yourTurn.length < 2)
    issues.add(where, 'needs 2–3 "your turn" problems');
  else l.yourTurn.forEach((p, i) => validateProblem(issues, `${where}.yourTurn[${i}]`, p));
  if (!Array.isArray(l.videos) || l.videos.length < 1 || l.videos.length > 3)
    issues.add(where, 'needs 1–3 video suggestions');
  else
    l.videos.forEach((v, i) => {
      if (!isObj(v)) return issues.add(`${where}.videos[${i}]`, 'must be an object');
      need(issues, `${where}.videos[${i}]`, v, ['channel', 'topic', 'searchQuery']);
    });
  if (!Array.isArray(l.quiz) || l.quiz.length === 0) issues.add(where, 'needs a quick-check quiz');
  else
    l.quiz.forEach((q, i) => {
      const w = `${where}.quiz[${i}]`;
      if (!isObj(q)) return issues.add(w, 'must be an object');
      if (!Array.isArray(q.choices) || !isNum(q.correctIndex) || q.correctIndex >= q.choices.length)
        issues.add(w, 'correctIndex must point at one of the choices');
    });
}

export function validateEngineerCard(issues: Issues, where: string, c: unknown) {
  if (!isObj(c)) return issues.add(where, 'card must be an object');
  need(issues, where, c, ['id', 'name', 'field']);
  if (!Array.isArray(c.facts) || c.facts.length === 0) issues.add(where, 'needs facts');
  if (!Array.isArray(c.sources) || c.sources.length === 0) issues.add(where, 'every card needs sources');
}

/** Checks that every prerequisite points at a real concept and there are no loops. */
export function validateConceptGraph(issues: Issues, concepts: Concept[]) {
  const ids = new Set(concepts.map((c) => c.id));
  for (const c of concepts)
    for (const p of c.prerequisites)
      if (!ids.has(p)) issues.add(`concept ${c.id}`, `unknown prerequisite "${p}"`);
  // Loop check (depth-first search with colours).
  const state = new Map<string, 'visiting' | 'done'>();
  const byId = new Map(concepts.map((c) => [c.id, c]));
  const visit = (id: string, path: string[]) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'visiting') {
      issues.add('concept graph', `prerequisite loop: ${[...path, id].join(' → ')}`);
      return;
    }
    state.set(id, 'visiting');
    for (const p of byId.get(id)?.prerequisites ?? []) if (ids.has(p)) visit(p, [...path, id]);
    state.set(id, 'done');
  };
  for (const c of concepts) visit(c.id, []);
}
