import { describe, expect, it } from 'vitest';
import { scheduleQuestions, scheduleStyles } from '@/content';
import { recommendSchedule } from './recommend';

const pick = (labels: Record<string, string>) => {
  const answers: Record<string, number> = {};
  for (const q of scheduleQuestions) {
    const i = q.options.findIndex((o) => o.label.startsWith(labels[q.id]));
    if (i >= 0) answers[q.id] = i;
  }
  return answers;
};

describe('schedule recommendation', () => {
  it('unpredictable week + short focus → Tonight’s Plan', () => {
    const r = recommendSchedule(scheduleStyles, scheduleQuestions, pick({ predictable: 'Not at all', focus: '15', goal: 'Keeping', tests: 'Sometimes' }));
    expect(r.styleId).toBe('tonights-plan');
  });

  it('frequent tests + test focus → Class-First', () => {
    const r = recommendSchedule(scheduleStyles, scheduleQuestions, pick({ predictable: 'Somewhat', focus: '45', goal: 'Doing well', tests: 'Almost' }));
    expect(r.styleId).toBe('class-first');
  });

  it('predictable week + long focus + skills → Steady Week', () => {
    const r = recommendSchedule(scheduleStyles, scheduleQuestions, pick({ predictable: 'Very', focus: '1.5', goal: 'Building', tests: 'Rarely' }));
    expect(r.styleId).toBe('steady-week');
  });

  it('adds scores correctly (hand count)', () => {
    // Very(3,0,1) + 45–60(2,1,2) + Building(3,1,0) + Sometimes(1,1,1) = steady 9, tonight 3, class 4
    const r = recommendSchedule(scheduleStyles, scheduleQuestions, pick({ predictable: 'Very', focus: '45', goal: 'Building', tests: 'Sometimes' }));
    expect(r.ranking).toEqual([
      { styleId: 'steady-week', score: 9 },
      { styleId: 'class-first', score: 4 },
      { styleId: 'tonights-plan', score: 3 },
    ]);
  });

  it('with no answers it still returns a stable choice', () => {
    expect(recommendSchedule(scheduleStyles, scheduleQuestions, {}).styleId).toBe('steady-week');
  });
});
