import { FunToggles, ThemePicker } from '@/components/ThemePicker';
import { ScheduleQuiz } from '@/components/ScheduleQuiz';
import { CoursesEditor } from '@/components/CoursesEditor';
import { BackupPanel } from '@/components/BackupPanel';
import { AiPanel } from '@/components/AiPanel';
import { VoicePanel } from '@/components/VoicePanel';
import { useSettings, useStore } from '@/state/store';
import type { QualityMode } from '@/state/types';

export function Settings() {
  const s = useSettings();
  const update = useStore((st) => st.updateSettings);
  return (
    <div>
      <header className="page-head">
        <h1>Settings</h1>
        <p className="lede">Everything is saved on this laptop as you change it.</p>
      </header>

      <section className="section stack">
        <div className="section-head"><h2>Look</h2></div>
        <ThemePicker />
      </section>

      <section className="section">
        <div className="section-head"><h2>Extras</h2></div>
        <FunToggles />
      </section>

      <section className="section stack">
        <div className="section-head"><h2>Explainers & voice</h2></div>
        <VoicePanel />
      </section>

      <section className="section stack">
        <div className="section-head"><h2>3D quality</h2></div>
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

      <section className="section stack">
        <div className="section-head"><h2>Schedule style</h2></div>
        <ScheduleQuiz />
      </section>

      <section className="section stack">
        <div className="section-head"><h2>This semester's courses</h2></div>
        <CoursesEditor />
      </section>

      <section className="section stack">
        <div className="section-head"><h2>AI tutor (optional)</h2></div>
        <AiPanel />
      </section>

      <section className="section stack">
        <div className="section-head"><h2>Backup & reset</h2></div>
        <BackupPanel />
      </section>
    </div>
  );
}
