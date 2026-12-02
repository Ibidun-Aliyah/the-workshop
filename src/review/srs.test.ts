import { describe, expect, it } from 'vitest';
import { addDays, dueCards, newCard, reviewCard, today } from './srs';

describe('spaced review', () => {
  it('dates: adding days works across month and year ends', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-02-27', 2)).toBe('2026-03-01');
    expect(today(new Date(2026, 11, 2))).toBe('2026-12-02');
  });

  it('a new card is due tomorrow; correct answers push it further out (1, 2, 4, 8 … days)', () => {
    let c = newCard('2026-12-02');
    expect(c.due).toBe('2026-12-03');
    c = reviewCard(c, true, '2026-12-03');
    expect([c.box, c.due]).toEqual([1, '2026-12-05']);
    c = reviewCard(c, true, '2026-12-05');
    expect([c.box, c.due]).toEqual([2, '2026-12-09']);
  });

  it('a wrong answer sends the card back to box 0, due tomorrow', () => {
    let c = { box: 4, due: '2026-12-02', lapses: 0 };
    c = reviewCard(c, false, '2026-12-02');
    expect(c).toMatchObject({ box: 0, due: '2026-12-03', lapses: 1 });
  });

  it('the box never goes past the last one', () => {
    let c = { box: 5, due: '2026-12-02', lapses: 0 };
    c = reviewCard(c, true, '2026-12-02');
    expect(c.box).toBe(5);
    expect(c.due).toBe('2027-01-03'); // 32 days later
  });

  it('due cards: only due ones, most overdue first, mixed across lessons, capped', () => {
    const cards = {
      'a|quiz|1': { box: 0, due: '2026-12-01', lapses: 0 },
      'a|quiz|2': { box: 0, due: '2026-12-01', lapses: 0 },
      'a|quiz|3': { box: 0, due: '2026-12-01', lapses: 0 },
      'b|quiz|1': { box: 0, due: '2026-12-02', lapses: 0 },
      'c|quiz|1': { box: 0, due: '2026-12-09', lapses: 0 }, // not due
    };
    const due = dueCards(cards, '2026-12-02', 3);
    expect(due).toEqual(['a|quiz|1', 'b|quiz|1', 'a|quiz|2']);
    expect(dueCards(cards, '2026-12-02')).not.toContain('c|quiz|1');
  });
});
