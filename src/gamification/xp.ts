/**
 * XP, LEVELS, BADGES and STREAKS — all CALCULATED from real progress, never
 * stored as a running total. So XP can't be farmed by clicking: it only goes up
 * when she solves problems, finishes lessons and REMEMBERS things in review.
 *
 *   solved problem ............ 15 XP (+5 per extra number set, up to 3)
 *   correct quick-check answer   5 XP
 *   finished lesson ........... 50 XP (30 if skipped via placement)
 *   review card ............... 5 XP per box it has climbed — only once it has
 *                               actually been reviewed (stronger memory = more XP)
 */
import type { Badge } from '@/content/schema';
import type { Progress } from '@/state/types';

export const LEVELS = [
  { name: 'Apprentice', xp: 0 },
  { name: 'Technician', xp: 300 },
  { name: 'Engineer', xp: 900 },
  { name: 'Senior Engineer', xp: 2000 },
  { name: 'Chief Engineer', xp: 4000 },
  { name: 'Race Engineer', xp: 7000 },
];

/** Correct answer index per quiz question, per lesson (so XP can count correct answers). */
export type QuizKey = Record<string, Record<string, number>>;

export function computeXp(p: Progress, quizKey: QuizKey = {}): number {
  let xp = 0;
  for (const [lessonId, lp] of Object.entries(p.lessons)) {
    for (const pr of Object.values(lp.problems)) {
      if (pr.solvedCount > 0) xp += 15 + 5 * Math.min(3, pr.solvedCount - 1);
    }
    const key = quizKey[lessonId] ?? {};
    for (const [qid, choice] of Object.entries(lp.quiz)) if (key[qid] === choice) xp += 5;
    if (lp.status === 'done') xp += lp.placedOut ? 30 : 50;
  }
  for (const c of Object.values(p.review)) if (c.lastReviewed) xp += 5 * c.box;
  return xp;
}

export function levelFor(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].xp) i++;
  const cur = LEVELS[i];
  const next = LEVELS[i + 1];
  return {
    index: i,
    name: cur.name,
    /** 0–1 progress to the next level (1 at the top level). */
    progress: next ? (xp - cur.xp) / (next.xp - cur.xp) : 1,
    nextName: next?.name,
    toNext: next ? next.xp - xp : 0,
  };
}

/** Which badges are earned. Unknown rules (for stations not built yet) are never earned. */
export function earnedBadges(badges: Badge[], p: Progress, lessonTracks: Record<string, string>): string[] {
  const done = Object.entries(p.lessons).filter(([, l]) => l.status === 'done').map(([id]) => id);
  const solvedIds = new Set(
    Object.values(p.lessons).flatMap((l) => Object.entries(l.problems).filter(([, pr]) => pr.solvedCount > 0).map(([id]) => id)),
  );
  const comebacks = Object.values(p.lessons)
    .flatMap((l) => Object.values(l.problems))
    .filter((pr) => pr.solved && pr.wrong >= 2).length;
  const strongCards = Object.values(p.review).filter((c) => c.box >= 2 && c.lastReviewed).length;
  const tracksDone = new Set(done.map((id) => lessonTracks[id]).filter(Boolean)).size;

  return badges
    .filter((b) => {
      const [kind, arg = ''] = b.rule.split(':');
      switch (kind) {
        case 'lessons-done':
          return done.length >= Number(arg);
        case 'lessons-done-ids':
          return arg.split(',').every((id) => done.includes(id));
        case 'problem-solved':
          return solvedIds.has(arg);
        case 'comeback':
          return comebacks >= Number(arg || 1);
        case 'review-strong':
          return strongCards >= Number(arg);
        case 'tracks-done':
          return tracksDone >= Number(arg);
        default:
          return false; // badges for stations that don't exist yet
      }
    })
    .map((b) => b.id);
}

/**
 * Gentle streak: counts study days going back from today. Gaps of up to
 * `graceDays` missed days in a row don't break it (power cuts, busy weeks).
 * Today not studied yet doesn't break it either.
 */
export function gentleStreak(studyDays: string[], today: string, graceDays = 2): number {
  const set = new Set(studyDays);
  const back = (d: string, n: number) => {
    const [y, m, dd] = d.split('-').map(Number);
    return new Date(Date.UTC(y, m - 1, dd - n)).toISOString().slice(0, 10);
  };
  let streak = 0;
  let gap = 0;
  let day = today;
  for (let i = 0; i < 400; i++) {
    if (set.has(day)) {
      streak++;
      gap = 0;
    } else if (day !== today) {
      gap++;
      if (gap > graceDays) break;
    }
    day = back(day, 1);
  }
  return streak;
}
