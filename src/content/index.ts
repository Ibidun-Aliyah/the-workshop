/**
 * Content loader.
 * Small, always-needed files (tracks, concepts, courses, schedule) are imported
 * directly. Lessons and explainers are loaded lazily, one file at a time, so the
 * first page load stays small.
 */
import tracksJson from '@content/tracks.json';
import conceptsJson from '@content/concepts.json';
import semesterJson from '@content/courses/semester.json';
import scheduleJson from '@content/schedule/styles.json';
import badgesJson from '@content/gamification/badges.json';
import engineersJson from '@content/gamification/engineers.json';
import type {
  Badge,
  Concept,
  Course,
  EngineerCard,
  QuizQuestion,
  Explainer,
  Lesson,
  ScheduleQuestion,
  ScheduleStyle,
  Track,
} from './schema';

export const tracks = tracksJson as Track[];
export const concepts = conceptsJson as Concept[];
export const defaultCourses = semesterJson.courses as Course[];
export const scheduleStyles = scheduleJson.styles as ScheduleStyle[];
export const scheduleQuestions = scheduleJson.questions as ScheduleQuestion[];
export const badges = badgesJson as Badge[];
export const engineers = engineersJson as EngineerCard[];

// Vite turns these into one small file per lesson, fetched only when opened.
const lessonFiles = import.meta.glob<Lesson>('/content/lessons/*.json', { import: 'default' });
const explainerFiles = import.meta.glob<Explainer>('/content/explainers/*.json', { import: 'default' });

// Small per-lesson facts needed on Home without loading whole lessons
// (Vite pulls just these fields out of each JSON file).
const metaCourses = import.meta.glob<string[] | undefined>('/content/lessons/*.json', { import: 'courses', eager: true });
const metaMinutes = import.meta.glob<number>('/content/lessons/*.json', { import: 'estimatedMinutes', eager: true });
const metaQuiz = import.meta.glob<QuizQuestion[]>('/content/lessons/*.json', { import: 'quiz', eager: true });
const idOf = (path: string) => path.split('/').pop()!.replace('.json', '');
export const lessonMeta: Record<string, { courses: string[]; minutes: number }> = Object.fromEntries(
  Object.keys(metaMinutes).map((p) => [idOf(p), { courses: metaCourses[p] ?? [], minutes: metaMinutes[p] }]),
);

/** Correct answer per quick-check question, per lesson (for XP). */
export const quizKey: Record<string, Record<string, number>> = Object.fromEntries(
  Object.entries(metaQuiz).map(([p, qs]) => [idOf(p), Object.fromEntries(qs.map((q) => [q.id, q.correctIndex]))]),
);

export const lessonIds = Object.keys(lessonFiles).map((p) => p.split('/').pop()!.replace('.json', ''));

export async function loadLesson(id: string): Promise<Lesson | undefined> {
  return lessonFiles[`/content/lessons/${id}.json`]?.();
}

export async function loadExplainer(id: string): Promise<Explainer | undefined> {
  return explainerFiles[`/content/explainers/${id}.json`]?.();
}
