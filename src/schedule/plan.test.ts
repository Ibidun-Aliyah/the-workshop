import { describe, expect, it } from 'vitest';
import { makePlan, rankLessons, weekStart, type PlanInput, type PlanLesson } from './plan';

const L = (id: string, track: PlanLesson['track'], extra: Partial<PlanLesson> = {}): PlanLesson => ({
  id,
  title: id,
  track,
  status: 'available',
  minutes: 30,
  courseScore: 0,
  courseNames: [],
  ...extra,
});

const base: PlanInput = {
  style: 'tonights-plan',
  today: '2026-12-02', // a Wednesday
  focus: 1,
  reviewDue: 0,
  lessons: [L('m1', 'M'), L('m2', 'M'), L('k1', 'K'), L('e1', 'E'), L('f1', 'F', { status: 'locked' })],
};

describe('schedule planner', () => {
  it('weeks start on Monday', () => {
    expect(weekStart('2026-12-02')).toBe('2026-11-30');
    expect(weekStart('2026-11-30')).toBe('2026-11-30');
    expect(weekStart('2026-12-06')).toBe('2026-11-30'); // Sunday
  });

  it("Tonight's Plan: due reviews first, then lessons from different tracks, never locked ones", () => {
    const plan = makePlan({ ...base, reviewDue: 4 })!;
    expect(plan.blocks[0].kind).toBe('review');
    const lessonTracks = plan.blocks.filter((b) => b.kind === 'lesson').map((b) => b.href);
    expect(lessonTracks).toHaveLength(2);
    expect(plan.blocks.some((b) => b.href?.includes('f1'))).toBe(false);
    const tracks = plan.blocks.filter((b) => b.kind === 'lesson').map((b) => b.href!.slice(-2, -1));
    expect(new Set(tracks).size).toBe(tracks.length);
  });

  it('short focus → at most 2 blocks', () => {
    expect(makePlan({ ...base, focus: 0, reviewDue: 3 })!.blocks).toHaveLength(2);
  });

  it('a lesson in progress comes first', () => {
    const plan = makePlan({ ...base, lessons: [...base.lessons, L('e2', 'E', { status: 'in-progress', lastActive: '2026-12-01' })] })!;
    expect(plan.blocks[0].href).toBe('#/lesson/e2');
    expect(plan.blocks[0].title).toMatch(/Continue/);
  });

  it('a started track untouched for 10+ days gets nudged back in', () => {
    const lessons = [L('m1', 'M', { status: 'done', lastActive: '2026-11-18' }), L('m2', 'M'), L('k1', 'K', { lastActive: '2026-12-01', status: 'available' }), L('e1', 'E')];
    const ranked = rankLessons({ ...base, lessons }, false);
    expect(ranked[0].lesson.id).toBe('m2');
    expect(ranked[0].reason).toMatch(/14 days/);
  });

  it('Class-First puts course-linked lessons first', () => {
    const lessons = [L('m1', 'M'), L('k1', 'K'), L('e1', 'E', { courseScore: 2, courseNames: ['Machine Power & Drives'] })];
    const plan = makePlan({ ...base, style: 'class-first', lessons })!;
    expect(plan.blocks[0].href).toBe('#/lesson/e1');
    expect(plan.blocks[0].reason).toMatch(/Machine Power/);
  });

  it('Steady Week: 3 lessons from 3 tracks + 1 project + 1 mixed review; done ones are ticked', () => {
    const lessons = [L('m1', 'M', { status: 'done', completedOn: '2026-12-01', lastActive: '2026-12-01' }), L('m2', 'M'), L('k1', 'K'), L('e1', 'E')];
    const plan = makePlan({ ...base, style: 'steady-week', lessons })!;
    const lessonsInPlan = plan.blocks.filter((b) => b.kind === 'lesson');
    expect(lessonsInPlan).toHaveLength(3);
    expect(lessonsInPlan[0]).toMatchObject({ done: true });
    expect(plan.blocks.filter((b) => b.kind === 'project')).toHaveLength(1);
    expect(plan.blocks.filter((b) => b.kind === 'mixed-review')).toHaveLength(1);
    expect(lessonsInPlan.map((b) => b.href)).not.toContain('#/lesson/m2'); // M already covered this week
  });

  it('with no style chosen there is no plan; with nothing to do it says so', () => {
    expect(makePlan({ ...base, style: null })).toBeNull();
    const p = makePlan({ ...base, lessons: [L('a', 'M', { status: 'done' })] })!;
    expect(p.blocks[0].kind).toBe('rest');
  });
});
