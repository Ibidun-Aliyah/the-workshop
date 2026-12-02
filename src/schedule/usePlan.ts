/** Builds today's plan from the saved progress + content (see plan.ts for the rules). */
import { concepts, lessonMeta } from '@/content';
import { useLearner } from '@/state/store';
import { layoutSkillMap } from '@/skillmap/layout';
import { dueCards, today } from '@/review/srs';
import { makePlan, type PlanLesson } from './plan';

export function usePlan() {
  const learner = useLearner();
  const { nodes } = layoutSkillMap(concepts, learner.progress.lessons);
  const now = today();
  const lessons: PlanLesson[] = nodes
    .filter((n) => n.concept.lessonId)
    .map((n) => {
      const id = n.concept.lessonId!;
      const lp = learner.progress.lessons[id];
      const meta = lessonMeta[id] ?? { courses: [], minutes: 30 };
      let courseScore = 0;
      const courseNames: string[] = [];
      for (const c of learner.courses) {
        const s = (meta.courses.includes(c.id) || c.concepts.includes(n.concept.id) ? 2 : 0) + (c.tracks.includes(n.concept.track) ? 1 : 0);
        if (s > 0) courseNames.push(c.title);
        courseScore = Math.max(courseScore, s);
      }
      return {
        id,
        title: n.concept.title,
        track: n.concept.track,
        status: n.status === 'soon' ? 'locked' : n.status,
        minutes: meta.minutes,
        lastActive: lp?.updatedAt?.slice(0, 10),
        completedOn: lp?.completedAt?.slice(0, 10),
        courseScore,
        courseNames: courseNames.slice(0, 2),
      } satisfies PlanLesson;
    });
  const review = learner.progress.review;
  const lastReview = Object.values(review)
    .map((c) => c.lastReviewed ?? '')
    .sort()
    .pop();
  const reviewDue = dueCards(review, now, 999).length;
  const plan = makePlan({
    style: learner.settings.scheduleStyle,
    today: now,
    focus: learner.settings.scheduleAnswers.focus ?? 1,
    lessons,
    reviewDue,
    lastReview: lastReview || undefined,
  });
  return { plan, reviewDue };
}
