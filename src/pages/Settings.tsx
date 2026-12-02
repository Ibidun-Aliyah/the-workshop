import { FunToggles, ThemePicker } from '@/components/ThemePicker';
import { ScheduleQuiz } from '@/components/ScheduleQuiz';
import { CoursesEditor } from '@/components/CoursesEditor';
import { BackupPanel } from '@/components/BackupPanel';
import { AiPanel } from '@/components/AiPanel';
import { useSettings, useStore } from '@/state/store';
import type { QualityMode } from '@/state/types';

export function Settings() {
  const s = useSettings();
  const update = useStore((st) => st.updateSettings);
  return (
    <div className="stack">
      <h1>Settings</h1>

      <section className="card stack">
        <h2>Look</h2>
        <ThemePicker />
      </section>

      <section className="card">
        <h2>Extras</h2>
        <FunToggles />
        <label className="toggle">
          <input type="checkbox" checked={s.narration} onChange={(e) => update({ narration: e.target.checked })} />
          <span>
            <strong>Narration</strong>
            <br />
            <span className="muted small">Explainers read their captions aloud with your browser's built-in voice (free, works offline).</span>
          </span>
        </label>
      </section>

      <section className="card stack">
        <h2>3D quality</h2>
        <div className="segmented" role="group" aria-label="3D quality">
          {(['low', 'medium', 'high'] as QualityMode[]).map((q) => (
            <button key={q} aria-pressed={s.quality === q} onClick={() => update({ quality: q })}>
              {q[0].toUpperCase() + q.slice(1)}
            </button>
          ))}
        </div>
        <p className="muted small">
          Low is best for a 4 GB laptop: sharp enough, smooth, and light on memory. Try Medium only if Low feels fine and you want smoother
          edges.
        </p>
      </section>

      <section className="card stack">
        <h2>Schedule style</h2>
        <ScheduleQuiz />
      </section>

      <section className="card stack">
        <h2>This semester's courses</h2>
        <CoursesEditor />
      </section>

      <section className="card stack">
        <h2>AI tutor (optional)</h2>
        <AiPanel />
      </section>

      <section className="card stack">
        <h2>Backup & reset</h2>
        <BackupPanel />
      </section>
    </div>
  );
}
