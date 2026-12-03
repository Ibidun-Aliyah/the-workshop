import { describe, expect, it } from 'vitest';
import type { Progress } from '@/state/types';
import { computeXp, earnedBadges, gentleStreak, levelFor } from './xp';

const empty: Progress = { lessons: {}, xp: 0, badges: [], studyDays: [], videoLinks: {}, review: {}, placementDone: [], levelSeen: 0, studio: { input: '', values: {}, scenarios: [] } };
const prob = (solvedCount: number, wrong = 0) => ({ seed: 1, wrong, solved: solvedCount > 0, revealed: false, solvedCount, lastInput: '' });

describe('XP', () => {
  it('counts solved problems, correct quiz answers, finished lessons and review strength (hand total)', () => {
    const p: Progress = {
      ...empty,
      lessons: {
        'k-fk': { status: 'done', section: 8, updatedAt: '', problems: { a: prob(1), b: prob(3), c: prob(0, 2) }, quiz: { q1: 0, q2: 2 } },
      },
      review: { x: { box: 2, due: '2026-12-10', lapses: 0, lastReviewed: '2026-12-06' }, y: { box: 2, due: '2026-12-10', lapses: 0 } },
    };
    // a: 15, b: 15 + 2×5 = 25, c: 0, quiz: q1 right (5), q2 wrong, lesson: 50,
    // review: x reviewed in box 2 → 10; y never reviewed (placement) → 0. Total 105
    expect(computeXp(p, { 'k-fk': { q1: 0, q2: 1 } })).toBe(105);
  });

  it('opening things or answering wrong earns nothing', () => {
    const p: Progress = { ...empty, lessons: { a: { status: 'in-progress', section: 3, updatedAt: '', problems: { x: prob(0, 3) }, quiz: { q: 1 } } } };
    expect(computeXp(p, { a: { q: 0 } })).toBe(0);
  });

  it('levels and progress to the next level', () => {
    expect(levelFor(0)).toMatchObject({ name: 'Apprentice', progress: 0, toNext: 300 });
    expect(levelFor(450)).toMatchObject({ name: 'Technician', progress: 0.25 });
    expect(levelFor(99999)).toMatchObject({ name: 'Race Engineer', progress: 1 });
  });
});

describe('badges', () => {
  const badges = [
    { id: 'first', name: '', description: '', rule: 'lessons-done:1' },
    { id: 'joint', name: '', description: '', rule: 'lessons-done-ids:k-fk,k-ik' },
    { id: 'comeback', name: '', description: '', rule: 'comeback:1' },
    { id: 'future', name: '', description: '', rule: 'solder-streak:10' },
  ];
  it('earns only what the progress shows', () => {
    const p: Progress = {
      ...empty,
      lessons: { 'k-fk': { status: 'done', section: 0, updatedAt: '', problems: { a: prob(1, 2) }, quiz: {} } },
    };
    expect(earnedBadges(badges, p, { 'k-fk': 'K' })).toEqual(['first', 'comeback']);
  });
});

describe('gentle streak', () => {
  it('counts days, forgives gaps of up to 2 days, and today not studied yet is fine', () => {
    expect(gentleStreak(['2026-12-01', '2026-12-02'], '2026-12-02')).toBe(2);
    expect(gentleStreak(['2026-11-28', '2026-12-01'], '2026-12-02')).toBe(2); // gap of 2 days forgiven
    expect(gentleStreak(['2026-11-27', '2026-12-01'], '2026-12-02')).toBe(1); // gap of 3 breaks it
    expect(gentleStreak([], '2026-12-02')).toBe(0);
  });
});
