import { describe, expect, it } from 'vitest';
import type { Concept } from '@/content/schema';
import type { LessonProgress } from '@/state/types';
import { conceptStatus, depths, layoutSkillMap, nextLesson } from './layout';

const C: Concept[] = [
  { id: 'a', track: 'M', term: 1, title: 'A', prerequisites: [] },
  { id: 'b', track: 'K', term: 1, title: 'B', prerequisites: ['a'], lessonId: 'lb' },
  { id: 'c', track: 'K', term: 1, title: 'C', prerequisites: ['b'], lessonId: 'lc' },
  { id: 'd', track: 'K', term: 1, title: 'D', prerequisites: [] },
];
const lp = (status: LessonProgress['status']): LessonProgress => ({ status, section: 0, updatedAt: '', problems: {}, quiz: {} });

describe('skill map', () => {
  it('depth = longest prerequisite chain', () => {
    const d = depths(C);
    expect([d.get('a'), d.get('b'), d.get('c'), d.get('d')]).toEqual([0, 1, 2, 0]);
  });

  it('statuses: no lesson = soon; unfinished prerequisite lesson = locked', () => {
    expect(conceptStatus(C[0], C, {})).toBe('soon');
    expect(conceptStatus(C[1], C, {})).toBe('available'); // prerequisite "a" has no lesson yet, so it doesn't block
    expect(conceptStatus(C[2], C, {})).toBe('locked');
    expect(conceptStatus(C[2], C, { lb: lp('done') })).toBe('available');
    expect(conceptStatus(C[1], C, { lb: lp('in-progress') })).toBe('in-progress');
  });

  it('nodes in the same column never overlap, and sit below their prerequisites', () => {
    const { nodes } = layoutSkillMap(C, {});
    const k = nodes.filter((n) => n.concept.track === 'K').map((n) => n.row);
    expect(new Set(k).size).toBe(k.length);
    const row = (id: string) => nodes.find((n) => n.concept.id === id)!.row;
    expect(row('c')).toBeGreaterThan(row('b'));
  });

  it('suggests the lesson in progress before a new one', () => {
    expect(nextLesson(layoutSkillMap(C, {}).nodes)?.concept.id).toBe('b');
    expect(nextLesson(layoutSkillMap(C, { lb: lp('done'), lc: lp('in-progress') }).nodes)?.concept.id).toBe('c');
  });
});
