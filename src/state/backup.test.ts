import { describe, expect, it } from 'vitest';
import { BackupError, makeBackup, migrate, parseBackup } from './backup';
import { makeAppData } from './defaults';

describe('backup export/import', () => {
  it('round-trips data exactly', () => {
    const data = makeAppData();
    const learner = data.learners[data.activeLearnerId];
    learner.progress.xp = 120;
    learner.settings.theme = 'blueprint';
    const restored = parseBackup(makeBackup(data));
    expect(restored).toEqual(data);
  });

  it('never contains anything that looks like an API key field', () => {
    const text = makeBackup(makeAppData());
    expect(text.toLowerCase()).not.toContain('apikey');
    expect(text.toLowerCase()).not.toContain('api_key');
  });

  it('rejects files that are not backups, with a friendly message', () => {
    expect(() => parseBackup('hello')).toThrow(BackupError);
    expect(() => parseBackup('{"app":"something-else","data":{}}')).toThrow(/not a Workshop backup/);
  });

  it('fills in settings added after the backup was made', () => {
    const data = makeAppData();
    const id = data.activeLearnerId;
    // Pretend an old backup had no "narration" setting.
    const old = structuredClone(data) as unknown as Record<string, any>;
    delete old.learners[id].settings.narration;
    const fixed = migrate(old);
    expect(fixed.learners[id].settings.narration).toBe(false);
    expect(fixed.learners[id].settings.speechRate).toBe(0.85);
  });

  it('upgrades v1 lesson progress (adds problems and quiz)', () => {
    const data = makeAppData();
    const id = data.activeLearnerId;
    const old = structuredClone(data) as unknown as Record<string, any>;
    old.version = 1;
    old.learners[id].progress.lessons = { 'k-fk': { status: 'in-progress', section: 2, updatedAt: 'x' } };
    const fixed = migrate(old);
    expect(fixed.version).toBe(6);
    expect(fixed.learners[id].progress.review).toEqual({});
    expect(fixed.learners[id].progress.lessons['k-fk']).toMatchObject({ section: 2, problems: {}, quiz: {} });
  });

  it('v2 → v3 turns narration off', () => {
    const data = makeAppData();
    const id = data.activeLearnerId;
    const old = structuredClone(data) as unknown as Record<string, any>;
    old.version = 2;
    old.learners[id].settings.narration = true;
    expect(migrate(old).learners[id].settings.narration).toBe(false);
  });

  it('refuses data from a newer app version', () => {
    const data = { ...makeAppData(), version: 999 };
    expect(() => migrate(data as unknown as Record<string, unknown>)).toThrow(/newer version/);
  });
});
