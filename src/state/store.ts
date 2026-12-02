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
import type { AppData, Learner, Settings } from './types';
import { DATA_VERSION } from './types';

interface Actions {
  updateSettings: (patch: Partial<Settings>) => void;
  updateLearner: (patch: Partial<Omit<Learner, 'id' | 'settings'>>) => void;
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
