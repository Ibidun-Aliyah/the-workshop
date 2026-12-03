import { concepts, scheduleStyles, tracks } from '@/content';
import { SidekickSays } from '@/components/Volta';
import { useLearner } from '@/state/store';
import { SkillMap } from '@/skillmap/SkillMap';
import { layoutSkillMap, nextLesson } from '@/skillmap/layout';
import { usePlan } from '@/schedule/usePlan';
import { ProgressPanel } from '@/gamification/ProgressPanel';
import type { Block } from '@/schedule/plan';

const BLOCK_ICON: Record<Block['kind'], string> = { review: '🔁', lesson: '📘', project: '🛠️', 'mixed-review': '🔀', rest: '🌙' };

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
  const { plan, reviewDue } = usePlan();
  const placementLeft = tracks.filter(
    (t) => concepts.some((c) => c.track === t.id && c.lessonId) && !learner.progress.placementDone.includes(t.id),
  );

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
      {plan ? (
        <section className="card stack plan">
          <div>
            <h2 style={{ margin: 0 }}>{plan.title}</h2>
            <p className="muted small" style={{ margin: 0 }}>
              {plan.subtitle} <a href="#/settings">Change style</a>
            </p>
          </div>
          <ol className="plan-blocks">
            {plan.blocks.map((b, i) => (
              <li key={i} className={b.done ? 'done' : ''}>
                <span className="plan-icon" aria-hidden>
                  {b.done ? '✅' : BLOCK_ICON[b.kind]}
                </span>
                <div style={{ flex: 1 }}>
                  <strong>{b.title}</strong> {b.minutes > 0 && <span className="muted small">· ~{b.minutes} min</span>}
                  <br />
                  <span className="muted small">{b.reason}</span>
                </div>
                {b.href && !b.done && (
                  <a className="btn primary-link" href={b.href}>
                    Go →
                  </a>
                )}
              </li>
            ))}
          </ol>
        </section>
      ) : (
        next && (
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
        )
      )}
      <div className="row">
        {reviewDue > 0 && (
          <a className="btn" href="#/review">
            🔁 {reviewDue} review card{reviewDue === 1 ? '' : 's'} due
          </a>
        )}
        {placementLeft.length > 0 && (
          <a className="btn" href="#/placement">
            ⏩ Already know some of this? Take the placement check
          </a>
        )}
      </div>
      {settings.sidekick && (
        <SidekickSays>
          {next ? `I'd start with "${next.concept.title}". Tap it on the map or the button above!` : 'You finished every lesson so far! More are on the way.'}
        </SidekickSays>
      )}

      {settings.gamification && <ProgressPanel />}

      <section className="card">
        <h2>Skill Map</h2>
        <p className="muted small">
          Every concept, with arrows from what you need first. Coloured boxes have lessons; more arrive phase by phase.
        </p>
        <SkillMap />
      </section>

      <div className="grid">
        <section className="card">
          <h2>Your schedule style</h2>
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
        <h2>Coming next (Phase 2)</h2>
        <p className="muted">The 3D Workshop and your first full build: Project 1, the two-link robot arm that draws a square.</p>
      </section>
    </div>
  );
}
