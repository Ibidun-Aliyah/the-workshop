/**
 * Lessons finished before spaced review existed have no review cards.
 * This quietly adds them (once) by reading those lessons' content.
 */
import { useEffect } from 'react';
import { loadLesson } from '@/content';
import { useLearner, useStore } from '@/state/store';
import { cardsForLesson } from './srs';

export function useBackfillReviewCards() {
  const learner = useLearner();
  const addCards = useStore((s) => s.addCards);
  const doneIds = Object.entries(learner.progress.lessons)
    .filter(([, p]) => p.status === 'done')
    .map(([id]) => id)
    .filter((id) => !Object.keys(learner.progress.review).some((c) => c.startsWith(`${id}|`)))
    .join(',');
  useEffect(() => {
    if (!doneIds) return;
    for (const id of doneIds.split(',')) void loadLesson(id).then((l) => l && addCards(cardsForLesson(l)));
  }, [doneIds, addCards]);
}
