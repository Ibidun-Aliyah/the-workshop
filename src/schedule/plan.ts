/**
 * SCHEDULE PLANNER — turns the chosen style into concrete study blocks.
 *
 *  - Tonight's Plan: 1–3 short blocks for right now (2 if she focuses best in short bursts).
 *  - Steady Week:    this week's 3 lessons (3 different tracks) + 1 project session + 1 mixed review.
 *  - Class-First:    like Tonight's Plan, but lessons linked to her current courses come first.
 * Rules for all styles: due reviews come first; a started track untouched for
 * 10+ days gets nudged back in (so none goes past 2 weeks).
 * Pure functions (no React), so they're tested in plan.test.ts.
 */
import type { TrackId } from '@/content/schema';

export interface PlanLesson {
  id: string;
  title: string;
  track: TrackId;
  status: 'available' | 'in-progress' | 'done' | 'locked';
  minutes: number;
  /** yyyy-mm-dd of last activity (if any). */
  lastActive?: string;
  /** yyyy-mm-dd it was finished (if done). */
  completedOn?: string;
  /** How strongly it helps her current courses (0 = not at all). */
  courseScore: number;
  courseNames: string[];
}

export interface PlanInput {
  style: string | null;
  today: string;
  /** 0 = short bursts, 1 = 45–60 min, 2 = long sessions (from the schedule questions). */
  focus: number;
  /** In Skill Map order. */
  lessons: PlanLesson[];
  reviewDue: number;
  /** yyyy-mm-dd of the last review this week (for Steady Week). */
  lastReview?: string;
}

export type BlockKind = 'review' | 'lesson' | 'project' | 'mixed-review' | 'rest';
export interface Block {
  kind: BlockKind;
  title: string;
  minutes: number;
  reason: string;
  href?: string;
  done?: boolean;
}

export interface Plan {
  title: string;
  subtitle: string;
  blocks: Block[];
}

const daysBetween = (a: string, b: string) => {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
};

/** Monday of the week containing `date` (yyyy-mm-dd). */
export function weekStart(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = (dt.getUTCDay() + 6) % 7; // Monday = 0
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
}

/** Last activity per track (only tracks she has started). */
export function trackActivity(lessons: PlanLesson[]): Map<TrackId, string> {
  const m = new Map<TrackId, string>();
  for (const l of lessons) {
    const d = l.lastActive;
    if (d && (!m.has(l.track) || d > m.get(l.track)!)) m.set(l.track, d);
  }
  return m;
}

const lessonBlock = (l: PlanLesson, reason: string): Block => ({
  kind: 'lesson',
  title: l.status === 'in-progress' ? `Continue: ${l.title}` : l.title,
  minutes: l.status === 'in-progress' ? Math.ceil(l.minutes / 2) : l.minutes,
  reason,
  href: `#/lesson/${l.id}`,
  done: false,
});

/**
 * Lessons she could do next, best first:
 * in-progress first, then (optionally) by course link, then tracks not touched for longest.
 */
export function rankLessons(input: PlanInput, classFirst: boolean): { lesson: PlanLesson; reason: string }[] {
  const act = trackActivity(input.lessons);
  const staleness = (t: TrackId) => (act.has(t) ? daysBetween(act.get(t)!, input.today) : 999);
  const candidates = input.lessons.filter((l) => l.status === 'available' || l.status === 'in-progress');
  const order = new Map(input.lessons.map((l, i) => [l.id, i]));
  const scored = candidates.map((l) => {
    const stale = act.has(l.track) && staleness(l.track) >= 10;
    let score = 0;
    if (l.status === 'in-progress') score += 100;
    if (stale) score += 60;
    if (classFirst) score += l.courseScore * 20;
    score += Math.min(staleness(l.track), 30); // prefer tracks not touched recently
    const reason =
      l.status === 'in-progress'
        ? 'You started this — finishing it locks it in.'
        : stale
          ? `Your ${l.track} track hasn't been touched for ${staleness(l.track)} days — keep it fresh.`
          : classFirst && l.courseScore > 0
            ? `Helps with ${l.courseNames.join(', ')}.`
            : 'Next on your Skill Map.';
    return { lesson: l, reason, score };
  });
  scored.sort((a, b) => b.score - a.score || order.get(a.lesson.id)! - order.get(b.lesson.id)!);
  return scored;
}

function reviewBlock(n: number): Block {
  return { kind: 'review', title: `Review ${n} card${n === 1 ? '' : 's'}`, minutes: Math.min(15, 2 + n), reason: 'Due today — a few minutes now saves relearning later.', href: '#/review' };
}

function tonight(input: PlanInput, classFirst: boolean): Plan {
  const maxBlocks = input.focus === 0 ? 2 : 3;
  const blocks: Block[] = [];
  if (input.reviewDue > 0) blocks.push(reviewBlock(input.reviewDue));
  const usedTracks = new Set<TrackId>();
  for (const { lesson, reason } of rankLessons(input, classFirst)) {
    if (blocks.length >= maxBlocks) break;
    if (usedTracks.has(lesson.track) && lesson.status !== 'in-progress') continue; // mix tracks
    usedTracks.add(lesson.track);
    blocks.push(lessonBlock(lesson, reason));
  }
  if (blocks.length === 0)
    blocks.push({ kind: 'rest', title: 'All caught up!', minutes: 0, reason: 'No lessons or reviews waiting. Explore Math Studio or rest — rest is part of learning.' });
  const minutes = blocks.reduce((a, b) => a + b.minutes, 0);
  return {
    title: classFirst ? "Tonight's plan (Class-First)" : "Tonight's plan",
    subtitle: `About ${minutes} minutes. Do what you can — anything you skip simply moves to next time.`,
    blocks,
  };
}

function steadyWeek(input: PlanInput): Plan {
  const ws = weekStart(input.today);
  const doneThisWeek = input.lessons.filter((l) => l.completedOn && l.completedOn >= ws);
  const blocks: Block[] = [];
  const tracksUsed = new Set<TrackId>();
  for (const l of doneThisWeek.slice(0, 3)) {
    blocks.push({ ...lessonBlock(l, 'Done this week ✓'), title: l.title, done: true });
    tracksUsed.add(l.track);
  }
  const ranked = rankLessons(input, false);
  for (const pass of [true, false]) {
    for (const { lesson, reason } of ranked) {
      if (blocks.filter((b) => b.kind === 'lesson').length >= 3) break;
      if (blocks.some((b) => b.href === `#/lesson/${lesson.id}`)) continue;
      if (pass && tracksUsed.has(lesson.track)) continue; // first pass: 3 different tracks
      tracksUsed.add(lesson.track);
      blocks.push(lessonBlock(lesson, reason));
    }
  }
  blocks.push({
    kind: 'project',
    title: 'Project session',
    minutes: 60,
    reason: 'Workshop projects arrive in Phase 2. For now: replay the widgets and "Try with new numbers" on a lesson you found hard.',
  });
  const reviewedThisWeek = Boolean(input.lastReview && input.lastReview >= ws);
  blocks.push({
    kind: 'mixed-review',
    title: input.reviewDue > 0 ? `Mixed review (${input.reviewDue} due)` : 'Mixed review',
    minutes: 15,
    reason: 'Questions from different topics, mixed together.',
    href: '#/review',
    done: reviewedThisWeek && input.reviewDue === 0,
  });
  const done = blocks.filter((b) => b.done).length;
  return { title: 'This week', subtitle: `${done} of ${blocks.length} sessions done. Pick any day for each; the order is up to you.`, blocks };
}

export function makePlan(input: PlanInput): Plan | null {
  switch (input.style) {
    case 'tonights-plan':
      return tonight(input, false);
    case 'class-first':
      return tonight(input, true);
    case 'steady-week':
      return steadyWeek(input);
    default:
      return null;
  }
}
