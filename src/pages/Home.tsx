import { concepts, scheduleStyles, tracks } from '@/content';
import { SidekickSays } from '@/components/Volta';
import { useLearner } from '@/state/store';
import { SkillMap } from '@/skillmap/SkillMap';
import { layoutSkillMap, nextLesson } from '@/skillmap/layout';

const DAY = 24 * 60 * 60 * 1000;

/** Home. In Phase 1 this becomes the Skill Map with "This week" / "Tonight's plan". */
export function Home() {
  const learner = useLearner();
  const { settings, courses } = learner;
  const style = scheduleStyles.find((s) => s.id === settings.scheduleStyle);
  const lastBackup = settings.lastBackupAt ? new Date(settings.lastBackupAt).getTime() : null;
  const ageDays = (Date.now() - new Date(learner.createdAt).getTime()) / DAY;
  const needsBackup = ageDays > 3 && (!lastBackup || Date.now() - lastBackup > 7 * DAY);
  const next = nextLesson(layoutSkillMap(concepts, learner.progress.lessons).nodes);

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
      {next && (
        <section className="card row">
          <div style={{ flex: 1 }}>
            <p className="muted small" style={{ margin: 0 }}>
              {next.status === 'in-progress' ? 'Pick up where you left off' : 'Up next'}
            </p>
            <h2 style={{ margin: 0 }}>{next.concept.title}</h2>
          </div>
          <a className="btn primary-link" href={`#/lesson/${next.concept.lessonId}`}>
            {next.status === 'in-progress' ? 'Continue →' : 'Start →'}
          </a>
        </section>
      )}
      {settings.sidekick && (
        <SidekickSays>
          {next ? `I'd start with "${next.concept.title}". Tap it on the map or the button above!` : 'You finished every lesson so far! More are on the way.'}
        </SidekickSays>
      )}

      <section className="card">
        <h2>Skill Map</h2>
        <p className="muted small">
          Every concept, with arrows from what you need first. Coloured boxes have lessons; more arrive phase by phase.
        </p>
        <SkillMap />
      </section>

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
        <h2>Coming next (Phase 1b)</h2>
        <p className="muted">
          4 more Term-1 lessons · placement check · spaced review · your schedule plan for tonight/this week · Math Studio · XP, badges
          and the Hall of Engineers.
        </p>
      </section>
    </div>
  );
}
