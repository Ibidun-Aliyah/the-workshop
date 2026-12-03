import { defaultCourses } from '@/content';
import type { AppData, Learner, Settings } from './types';
import { DATA_VERSION } from './types';

export const defaultSettings: Settings = {
  theme: 'professional',
  colorMode: 'system',
  gamification: false,
  sidekick: false,
  celebrations: false,
  quality: 'low', // Low is the default: it must run smoothly on a 4 GB laptop.
  narration: false,
  voiceName: null,
  speechRate: 0.85,
  autoAdvance: false,
  aiProvider: 'off',
  scheduleStyle: null,
  scheduleAnswers: {},
  lastBackupAt: null,
};

/** A short random id (good enough for local data; not a security token). */
export function newId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function makeLearner(displayName = 'Learner'): Learner {
  return {
    id: newId(),
    displayName,
    createdAt: new Date().toISOString(),
    onboarded: false,
    settings: { ...defaultSettings },
    courses: structuredClone(defaultCourses),
    progress: { lessons: {}, xp: 0, badges: [], studyDays: [], videoLinks: {}, review: {}, placementDone: [], levelSeen: 0, studio: { input: '', values: {}, scenarios: [] } },
  };
}

export function makeAppData(): AppData {
  const learner = makeLearner();
  return { version: DATA_VERSION, activeLearnerId: learner.id, learners: { [learner.id]: learner } };
}
