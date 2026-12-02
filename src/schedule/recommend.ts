/**
 * Schedule-style recommender.
 * The learner answers a few quick questions; each answer adds points to each
 * style (see content/schedule/styles.json). The highest total wins.
 * Ties are broken by the order styles are listed in, so the result is stable.
 */
import type { ScheduleQuestion, ScheduleStyle } from '@/content/schema';

export interface Recommendation {
  styleId: string;
  score: number;
  /** Total for every style, highest first — shown so she can see why. */
  ranking: { styleId: string; score: number }[];
}

/** answers: question id → index of the chosen option. */
export function recommendSchedule(
  styles: ScheduleStyle[],
  questions: ScheduleQuestion[],
  answers: Record<string, number>,
): Recommendation {
  const totals = new Map<string, number>(styles.map((s) => [s.id, 0]));
  for (const q of questions) {
    const choice = answers[q.id];
    if (choice === undefined) continue;
    const option = q.options[choice];
    if (!option) continue;
    for (const [styleId, pts] of Object.entries(option.scores))
      if (totals.has(styleId)) totals.set(styleId, totals.get(styleId)! + pts);
  }
  const order = styles.map((s) => s.id);
  const ranking = [...totals.entries()]
    .map(([styleId, score]) => ({ styleId, score }))
    .sort((a, b) => b.score - a.score || order.indexOf(a.styleId) - order.indexOf(b.styleId));
  return { styleId: ranking[0].styleId, score: ranking[0].score, ranking };
}
