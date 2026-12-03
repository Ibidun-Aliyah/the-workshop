/**
 * Checks EVERY content file against the schema. If you add a lesson and this
 * fails, the message says exactly which field is wrong.
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  Issues,
  TRACK_IDS,
  validateConceptGraph,
  validateEngineerCard,
  validateExplainer,
  validateLesson,
  type Concept,
  type Course,
  type Track,
} from '../src/content/schema';
import { computeAnswer, fillTemplate, generateParams, withinTolerance } from '../src/lessons/check';
import { widgetNames } from '../src/widgets/registry';
import { sceneNames } from '../src/explainers/scenes';
import type { Lesson, Problem } from '../src/content/schema';
import semester from './courses/semester.json';
import schedule from './schedule/styles.json';
import tracks from './tracks.json';
import concepts from './concepts.json';
import badges from './gamification/badges.json';

const dir = (p: string) => join(__dirname, p);
const jsonFiles = (p: string) =>
  readdirSync(dir(p))
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ name: `${p}/${f}`, data: JSON.parse(readFileSync(join(dir(p), f), 'utf8')) }));

function expectNoIssues(issues: Issues) {
  expect(issues.list, issues.list.join('\n')).toEqual([]);
}

describe('content', () => {
  it('tracks: all seven, unique', () => {
    expect((tracks as Track[]).map((t) => t.id).sort()).toEqual([...TRACK_IDS].sort());
  });

  it('concepts: valid tracks, real prerequisites, no loops, unique ids', () => {
    const issues = new Issues();
    const list = concepts as Concept[];
    const ids = list.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of list) if (!TRACK_IDS.includes(c.track)) issues.add(c.id, `bad track ${c.track}`);
    validateConceptGraph(issues, list);
    expectNoIssues(issues);
  });

  it('courses only link to concepts that exist', () => {
    const ids = new Set((concepts as Concept[]).map((c) => c.id));
    for (const c of semester.courses as Course[]) for (const k of c.concepts) expect(ids.has(k), `${c.id} → ${k}`).toBe(true);
  });

  it('schedule questions only score styles that exist', () => {
    const styleIds = new Set(schedule.styles.map((s) => s.id));
    for (const q of schedule.questions)
      for (const o of q.options) for (const id of Object.keys(o.scores)) expect(styleIds.has(id), `${q.id} → ${id}`).toBe(true);
  });

  it('badges have unique ids', () => {
    const ids = badges.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every lesson file is valid and points at a real explainer', () => {
    const issues = new Issues();
    const explainerIds = new Set(jsonFiles('explainers').map((f) => f.data.id));
    const conceptIds = new Set((concepts as Concept[]).map((c) => c.id));
    for (const f of jsonFiles('lessons')) {
      validateLesson(issues, f.name, f.data);
      if (!explainerIds.has(f.data.explainerId)) issues.add(f.name, `explainer "${f.data.explainerId}" not found`);
      for (const p of f.data.prerequisites ?? []) if (!conceptIds.has(p)) issues.add(f.name, `unknown prerequisite ${p}`);
    }
    expectNoIssues(issues);
  });

  it('every explainer file is valid', () => {
    const issues = new Issues();
    for (const f of jsonFiles('explainers')) validateExplainer(issues, f.name, f.data);
    expectNoIssues(issues);
  });

  it('every Hall of Engineers card has facts and sources', () => {
    const issues = new Issues();
    for (const f of jsonFiles('gamification').filter((f) => f.name.includes('engineers')))
      (f.data as unknown[]).forEach((c, i) => validateEngineerCard(issues, `${f.name}[${i}]`, c));
    expectNoIssues(issues);
  });

  it('every lesson uses a widget that exists, and every explainer scene a visual that exists', () => {
    for (const f of jsonFiles('lessons')) expect(widgetNames, f.name).toContain(f.data.widget.component);
    for (const f of jsonFiles('explainers'))
      for (const sc of f.data.scenes) expect(sceneNames, `${f.name} ${sc.id}`).toContain(sc.visual);
  });

  it('concepts point at lessons that exist', () => {
    const lessonIds = new Set(jsonFiles('lessons').map((f) => f.data.id));
    for (const c of concepts as Concept[]) if (c.lessonId) expect(lessonIds.has(c.lessonId), c.id).toBe(true);
  });

  it('every problem gives a real answer for many random number sets, and its text fills in cleanly', () => {
    for (const f of jsonFiles('lessons')) {
      const lesson = f.data as Lesson;
      for (const p of lesson.yourTurn as Problem[]) {
        for (let seed = 0; seed < 300; seed++) {
          const params = generateParams(p, seed);
          const where = `${f.name} ${p.id} seed ${seed} ${JSON.stringify(params)}`;
          const ans = computeAnswer(p, params);
          expect(Number.isFinite(ans), where).toBe(true);
          for (const text of [p.prompt, ...p.hints, ...p.solution.flatMap((s) => [s.math, s.note ?? ''])]) {
            const filled = fillTemplate(text, params);
            expect(filled, where).not.toMatch(/\[\[|⚠ERR|NaN|Infinity/);
          }
        }
      }
    }
  });

  it("a common mistake never equals the correct answer (otherwise it can't be diagnosed)", () => {
    for (const f of jsonFiles('lessons')) {
      for (const p of (f.data as Lesson).yourTurn as Problem[]) {
        for (const m of p.commonMistakes ?? []) {
          let clashes = 0;
          for (let seed = 0; seed < 200; seed++) {
            const params = generateParams(p, seed);
            const fake = { ...p, answer: m.answer };
            if (withinTolerance(computeAnswer(fake, params), computeAnswer(p, params), p.tolerance, p.absTolerance)) clashes++;
          }
          expect(clashes, `${f.name} ${p.id} mistake "${m.answer}"`).toBeLessThan(20);
        }
      }
    }
  });

  it('equations never use {param} placeholders (inside maths, use [[param]] so KaTeX braces stay safe)', () => {
    for (const f of jsonFiles('lessons')) {
      const lesson = f.data as Lesson;
      for (const p of lesson.yourTurn as Problem[])
        for (const st of p.solution)
          for (const name of Object.keys(p.params))
            expect(st.math, `${f.name} ${p.id}`).not.toMatch(new RegExp(`(?<![\\\\A-Za-z_^])\\{${name}\\}`));
    }
  });

  it('lesson-index.json is up to date (run "npm run index" if this fails)', async () => {
    // @ts-expect-error plain JS build script
    const { buildIndex } = await import('../scripts/build-lesson-index.mjs');
    const current = JSON.parse(readFileSync(join(__dirname, 'lesson-index.json'), 'utf8'));
    expect(current).toEqual(buildIndex(join(__dirname, 'lessons')));
  });
});
