/**
 * Backups: export progress to a file and import it again.
 *
 * Browser storage can be wiped (clearing site data, reinstalling Chrome), so
 * the app reminds her to export a backup now and then. API keys are never
 * part of a backup.
 */
import { defaultSettings } from './defaults';
import type { AppData, Learner } from './types';
import { DATA_VERSION } from './types';

const APP_TAG = 'the-workshop';

const emptyProgress = (): Learner['progress'] => ({ lessons: {}, xp: 0, badges: [], studyDays: [], videoLinks: {}, review: {}, placementDone: [], levelSeen: 0, studio: { input: '', values: {}, scenarios: [] } });

export interface BackupFile {
  app: typeof APP_TAG;
  format: 1;
  exportedAt: string;
  data: AppData;
}

export function makeBackup(data: AppData, now = new Date()): string {
  const file: BackupFile = { app: APP_TAG, format: 1, exportedAt: now.toISOString(), data };
  return JSON.stringify(file, null, 2);
}

export class BackupError extends Error {}

/** Reads a backup file's text. Throws BackupError with a friendly message if it's not valid. */
export function parseBackup(text: string): AppData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new BackupError('This file is not a Workshop backup (it is not valid JSON).');
  }
  const f = parsed as Partial<BackupFile>;
  if (!f || f.app !== APP_TAG || typeof f.data !== 'object' || f.data === null)
    throw new BackupError('This file is not a Workshop backup.');
  return migrate(f.data as unknown as Record<string, unknown>);
}

/**
 * Brings older saved data up to the current shape, and fills in any settings
 * added since it was saved (so new features get sensible defaults).
 */
export function migrate(raw: Record<string, unknown>): AppData {
  const version = typeof raw.version === 'number' ? raw.version : 0;
  if (version > DATA_VERSION)
    throw new BackupError('This backup was made by a newer version of the app. Update the app first.');
  const learners = (raw.learners ?? {}) as Record<string, Learner>;
  const ids = Object.keys(learners);
  if (ids.length === 0) throw new BackupError('This backup has no learner data in it.');
  const fixed: Record<string, Learner> = {};
  for (const id of ids) {
    const l = learners[id];
    // v1 → v2: lesson progress gained `problems` and `quiz`; progress gained `videoLinks` (filled by emptyProgress below).
    if (version < 2 && l.progress?.lessons) {
      for (const lp of Object.values(l.progress.lessons)) {
        lp.problems ??= {};
        lp.quiz ??= {};
      }
    }
    // v5 → v6: progress gained `studio` (filled by emptyProgress below).
    // v4 → v5: progress gained `levelSeen` (filled by emptyProgress below).
    // v3 → v4: progress gained `review` and `placementDone` (filled by emptyProgress below).
    // v2 → v3: narration became opt-in (the default voices sounded robotic), so switch it off.
    if (version < 3 && l.settings) l.settings.narration = false;
    fixed[id] = {
      ...l,
      settings: { ...defaultSettings, ...(l.settings ?? {}) },
      progress: { ...emptyProgress(), ...((l.progress ?? {}) as Partial<Learner['progress']>) },
      courses: Array.isArray(l.courses) ? l.courses : [],
    };
  }
  const active = typeof raw.activeLearnerId === 'string' && fixed[raw.activeLearnerId] ? raw.activeLearnerId : ids[0];
  return { version: DATA_VERSION, activeLearnerId: active, learners: fixed };
}
