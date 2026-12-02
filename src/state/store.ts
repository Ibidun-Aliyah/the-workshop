/**
 * The app's main store (Zustand). Components read from it with hooks like
 * `useSettings()`, and change it with the actions below. Every change is
 * autosaved (see storage.ts).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { makeAppData } from './defaults';
import { migrate } from './backup';
import { idbStorage } from './storage';
import type { AppData, Learner, LessonProgress, Settings } from './types';
import { DATA_VERSION } from './types';

interface Actions {
  updateSettings: (patch: Partial<Settings>) => void;
  updateLearner: (patch: Partial<Omit<Learner, 'id' | 'settings'>>) => void;
  /** Change one lesson's progress (creates it if new) and marks today as a study day. */
  updateLesson: (lessonId: string, fn: (p: LessonProgress) => LessonProgress) => void;
  /** Save (or clear, with '') a pasted video link. */
  setVideoLink: (key: string, url: string) => void;
  /** Replace everything (used by "Import backup"). */
  replaceAll: (data: AppData) => void;
  /** Start over with a fresh learner. */
  resetAll: () => void;
}

export type Store = AppData & Actions & { hydrated: boolean };

export const useStore = create<Store>()(
  persist(
    (setState, getState) => {
      const patchActive = (fn: (l: Learner) => Learner) => {
        const s = getState();
        const l = s.learners[s.activeLearnerId];
        setState({ learners: { ...s.learners, [l.id]: fn(l) } });
      };
      return {
        ...makeAppData(),
        hydrated: false,
        updateSettings: (patch) => patchActive((l) => ({ ...l, settings: { ...l.settings, ...patch } })),
        updateLearner: (patch) => patchActive((l) => ({ ...l, ...patch })),
        updateLesson: (lessonId, fn) =>
          patchActive((l) => {
            const before = l.progress.lessons[lessonId] ?? emptyLessonProgress();
            const after = { ...fn(before), updatedAt: new Date().toISOString() };
            const today = new Date().toISOString().slice(0, 10);
            const studyDays = l.progress.studyDays.includes(today) ? l.progress.studyDays : [...l.progress.studyDays, today];
            return { ...l, progress: { ...l.progress, studyDays, lessons: { ...l.progress.lessons, [lessonId]: after } } };
          }),
        setVideoLink: (key, url) =>
          patchActive((l) => {
            const videoLinks = { ...l.progress.videoLinks };
            if (url) videoLinks[key] = url;
            else delete videoLinks[key];
            return { ...l, progress: { ...l.progress, videoLinks } };
          }),
        replaceAll: (data) => setState({ ...data }),
        resetAll: () => setState({ ...makeAppData() }),
      };
    },
    {
      name: 'workshop-data',
      version: DATA_VERSION,
      storage: createJSONStorage(() => idbStorage),
      // Only save the data, not the functions or the "hydrated" flag.
      partialize: (s): AppData => ({ version: s.version, activeLearnerId: s.activeLearnerId, learners: s.learners }),
      migrate: (persisted) => migrate(persisted as Record<string, unknown>),
      onRehydrateStorage: () => () => useStore.setState({ hydrated: true }),
    },
  ),
);

/** The current learner. */
export const useLearner = () => useStore((s) => s.learners[s.activeLearnerId]);
/** The current learner's settings. */
export const useSettings = () => useStore((s) => s.learners[s.activeLearnerId].settings);

export function emptyLessonProgress(): LessonProgress {
  return { status: 'not-started', section: 0, updatedAt: new Date().toISOString(), problems: {}, quiz: {} };
}

/** One lesson's progress for the current learner (undefined if never opened). */
export const useLessonProgress = (lessonId: string) =>
  useStore((s) => s.learners[s.activeLearnerId].progress.lessons[lessonId]);
