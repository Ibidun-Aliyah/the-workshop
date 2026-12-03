import { badges, concepts, quizKey } from '@/content';
import { useLearner } from '@/state/store';
import { today } from '@/review/srs';
import { computeXp, earnedBadges, gentleStreak, levelFor } from './xp';

const lessonTracks = Object.fromEntries(concepts.filter((c) => c.lessonId).map((c) => [c.lessonId!, c.track]));

/** Everything the gamification UI needs, calculated from progress. */
export function useGamification() {
  const { progress } = useLearner();
  const xp = computeXp(progress, quizKey);
  const level = levelFor(xp);
  const earned = earnedBadges(badges, progress, lessonTracks);
  const streak = gentleStreak(progress.studyDays, today());
  return { xp, level, earned, streak };
}
