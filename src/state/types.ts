/**
 * The shape of everything the app saves.
 *
 * Designed for several learners from day one (community mode later): all
 * progress and settings hang off a learner, and `activeLearnerId` says whose
 * turn it is. For now there is one learner.
 */
import type { Course } from '@/content/schema';
import type { CardState } from '@/review/srs';

export type ThemeId = 'professional' | 'whimsy' | 'blueprint' | 'pitwall' | 'afrofuturist';
export type QualityMode = 'low' | 'medium' | 'high';
export type AiProvider = 'off' | 'claude' | 'gemini';

export interface Settings {
  theme: ThemeId;
  /** Light or dark. 'system' follows Windows' setting. */
  colorMode: 'light' | 'dark' | 'system';
  gamification: boolean;
  sidekick: boolean;
  celebrations: boolean;
  quality: QualityMode;
  /** Read explainer captions aloud with the browser's free text-to-speech. Off by default. */
  narration: boolean;
  /** Chosen browser voice (its name), or null for automatic. */
  voiceName: string | null;
  /** Speaking speed: 1 = normal. */
  speechRate: number;
  /** Explainers move to the next scene by themselves (off = wait for Next). */
  autoAdvance: boolean;
  /** Which AI tutor to use. Keys are NOT stored here (see src/ai/keys.ts). */
  aiProvider: AiProvider;
  /** Chosen schedule style id (content/schedule/styles.json). */
  scheduleStyle: string | null;
  /** Answers to the schedule quick questions (question id → option index). */
  scheduleAnswers: Record<string, number>;
  /** When she last exported a backup file (ISO time), for the weekly reminder. */
  lastBackupAt: string | null;
}

/** Progress on one "Your turn" problem. */
export interface ProblemProgress {
  /** Seed for the random numbers — saved so the same numbers come back after a reload. */
  seed: number;
  /** Wrong attempts on the current numbers (drives the hint ladder). */
  wrong: number;
  solved: boolean;
  /** She pressed "Show me" or used up 3 attempts. */
  revealed: boolean;
  /** How many different number sets she has solved (practice). */
  solvedCount: number;
  lastInput: string;
}

/** Per-lesson progress. */
export interface LessonProgress {
  status: 'not-started' | 'in-progress' | 'done';
  /** Which section of the lesson she was on, so she can resume after a power cut. */
  section: number;
  updatedAt: string;
  problems: Record<string, ProblemProgress>;
  /** Quick-check answers: question id → chosen option index. */
  quiz: Record<string, number>;
  completedAt?: string;
  /** True if she skipped it by passing the placement check. */
  placedOut?: boolean;
}

export interface Progress {
  lessons: Record<string, LessonProgress>;
  xp: number;
  badges: string[];
  /** ISO dates (yyyy-mm-dd) she studied on — for gentle streaks. */
  studyDays: string[];
  /** Direct video links she pasted to replace a search link. Key: "lessonId:videoIndex". */
  videoLinks: Record<string, string>;
  /** Spaced-review cards: card id → state (see src/review/srs.ts). */
  review: Record<string, CardState>;
  /** Tracks she has taken the placement check for. */
  placementDone: string[];
  /** Highest level already celebrated (so each level-up is celebrated once). */
  levelSeen: number;
  /** Math Studio: what she typed, slider values and saved scenarios. */
  studio: StudioState;
}

export interface StudioState {
  input: string;
  values: Record<string, number>;
  scenarios: { name: string; values: Record<string, number> }[];
}

export interface Learner {
  id: string;
  displayName: string;
  createdAt: string;
  onboarded: boolean;
  settings: Settings;
  /** Her own editable copy of the current-semester courses. */
  courses: Course[];
  progress: Progress;
}

/** Bump this when the saved shape changes, and add a step in migrate() (backup.ts). */
export const DATA_VERSION = 6;

export interface AppData {
  version: number;
  activeLearnerId: string;
  learners: Record<string, Learner>;
}
