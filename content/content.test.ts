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
});
