import { scheduleStyles, tracks } from '@/content';
import { SidekickSays } from '@/components/Volta';
import { useLearner } from '@/state/store';

const DAY = 24 * 60 * 60 * 1000;

/** Home. In Phase 1 this becomes the Skill Map with "This week" / "Tonight's plan". */
export function Home() {
  const learner = useLearner();
  const { settings, courses } = learner;
  const style = scheduleStyles.find((s) => s.id === settings.scheduleStyle);
  const lastBackup = settings.lastBackupAt ? new Date(settings.lastBackupAt).getTime() : null;
  const ageDays = (Date.now() - new Date(learner.createdAt).getTime()) / DAY;
  const needsBackup = ageDays > 3 && (!lastBackup || Date.now() - lastBackup > 7 * DAY);

  return (
    <div className="stack">
      <h1>Welcome back, {learner.displayName}</h1>
      {needsBackup && (
        <div className="banner">
          <span>It's been a while since your last backup. It takes 5 seconds and protects your progress.</span>
          <span className="spacer" />
          <a className="btn" href="#/settings">
            Back up now
          </a>
        </div>
      )}
      {settings.sidekick && (
        <SidekickSays>The Skill Map and your first lessons are being built. For now, try the 3D preview and the themes!</SidekickSays>
      )}

      <div className="grid">
        <section className="card">
          <h2>Your schedule</h2>
          {style ? (
            <>
              <p>
                <strong>{style.name}</strong> — {style.tagline}
              </p>
              <p className="muted small">{style.description}</p>
            </>
          ) : (
            <p className="muted">
              No style picked yet. <a href="#/settings">Answer 4 quick questions</a>.
            </p>
          )}
        </section>

        <section className="card">
          <h2>This semester</h2>
          {courses.length ? (
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {courses.map((c) => (
                <li key={c.id}>
                  {c.title} {c.tracks.length > 0 && <span className="muted small">({c.tracks.join(', ')})</span>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No courses added.</p>
          )}
        </section>

        <section className="card">
          <h2>Tracks</h2>
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }}>
            {tracks.map((t) => (
              <li key={t.id} style={{ display: 'grid', gridTemplateColumns: '28px 1fr', gap: 8, alignItems: 'start' }}>
                <span className="pill" style={{ background: t.color, color: '#111', borderColor: t.color, textAlign: 'center', padding: '1px 0' }}>
                  {t.id}
                </span>
                <span>
                  {t.name} <span className="muted small">· from Term {t.startsTerm}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <h2>Coming next (Phase 1)</h2>
        <p className="muted">
          Skill Map · placement check · lessons with interactive widgets and auto-checked problems · animated explainers with narration ·
          Math Studio · spaced review · XP, badges and the Hall of Engineers.
        </p>
      </section>
    </div>
  );
}
