/**
 * SPACED REVIEW (a simple "Leitner box" system — easy to understand and trust).
 *
 * Every quiz question and "your turn" problem of a finished lesson becomes a
 * review card. Each card sits in a box 0–5:
 *   - get it right → it moves up a box and comes back later (1, 2, 4, 8, 16, 32 days)
 *   - get it wrong → it goes back to box 0 and comes back tomorrow
 * So easy things fade into the background and shaky things come back often.
 */
import type { Lesson } from '@/content/schema';

export const INTERVAL_DAYS = [1, 2, 4, 8, 16, 32];

export interface CardState {
  box: number;
  /** yyyy-mm-dd */
  due: string;
  lastReviewed?: string;
  lapses: number;
}

export type CardKind = 'quiz' | 'problem';
export interface CardRef {
  id: string; // "lessonId|quiz|q1" or "lessonId|problem|fk-x"
  lessonId: string;
  kind: CardKind;
  itemId: string;
}

export const cardId = (lessonId: string, kind: CardKind, itemId: string) => `${lessonId}|${kind}|${itemId}`;
export function parseCardId(id: string): CardRef {
  const [lessonId, kind, itemId] = id.split('|');
  return { id, lessonId, kind: kind as CardKind, itemId };
}

/** Local date as yyyy-mm-dd (Lagos time is the laptop's time). */
export function today(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return today(new Date(y, m - 1, d + days));
}

/** All the review cards a lesson produces. */
export function cardsForLesson(lesson: Lesson): string[] {
  return [
    ...lesson.quiz.map((q) => cardId(lesson.id, 'quiz', q.id)),
    ...lesson.yourTurn.map((p) => cardId(lesson.id, 'problem', p.id)),
  ];
}

/** New cards start in `box` and are first due after that box's interval. */
export function newCard(now: string, box = 0): CardState {
  return { box, due: addDays(now, INTERVAL_DAYS[box]), lapses: 0 };
}

/** Update a card after a review. */
export function reviewCard(card: CardState, correct: boolean, now: string): CardState {
  if (correct) {
    const box = Math.min(card.box + 1, INTERVAL_DAYS.length - 1);
    return { ...card, box, due: addDays(now, INTERVAL_DAYS[box]), lastReviewed: now };
  }
  return { ...card, box: 0, due: addDays(now, INTERVAL_DAYS[0]), lastReviewed: now, lapses: card.lapses + 1 };
}

/**
 * Cards due today or earlier, most overdue first, then mixed across lessons
 * (interleaving: mixing topics helps memory more than doing one topic in a block).
 */
export function dueCards(cards: Record<string, CardState>, now: string, limit = 10): string[] {
  const due = Object.entries(cards)
    .filter(([, c]) => c.due <= now)
    .sort((a, b) => (a[1].due < b[1].due ? -1 : a[1].due > b[1].due ? 1 : a[1].box - b[1].box));
  // Round-robin across lessons.
  const byLesson = new Map<string, string[]>();
  for (const [id] of due) {
    const l = parseCardId(id).lessonId;
    byLesson.set(l, [...(byLesson.get(l) ?? []), id]);
  }
  const out: string[] = [];
  const queues = [...byLesson.values()];
  while (out.length < limit && queues.some((q) => q.length)) for (const q of queues) if (q.length && out.length < limit) out.push(q.shift()!);
  return out;
}
