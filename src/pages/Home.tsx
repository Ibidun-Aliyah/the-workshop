/**
 * HOME — tonight's plan on the left, a quiet side rail on the right,
 * and the Skill Map underneath.
 */
import { ArrowRight, BookOpen, Moon, RotateCcw, Shuffle, Wrench } from 'lucide-react';
import { concepts, scheduleStyles, tracks } from '@/content';
import { SidekickSays } from '@/components/Volta';
import { useLearner } from '@/state/store';
import { SkillMap } from '@/skillmap/SkillMap';
import { layoutSkillMap, nextLesson } from '@/skillmap/layout';
import { usePlan } from '@/schedule/usePlan';
import type { Block } from '@/schedule/plan';
import { ProgressPanel } from '@/gamification/ProgressPanel';

const DAY = 24 * 60 * 60 * 1000;
const BLOCK: Record<Block['kind'], { label: string; Icon: typeof BookOpen }> = {
  review: { label: 'Review', Icon: RotateCcw },
  lesson: { label: 'Lesson', Icon: BookOpen },
  project: { label: 'Project', Icon: Wrench },
  'mixed-review': { label: 'Mixed review', Icon: Shuffle },
  rest: { label: 'Rest', Icon: Moon },
};

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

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
  const dateLabel = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <header className="page-head">
        <span className="eyebrow">{dateLabel}</span>
        <h1>
          {greeting()}, {learner.displayName}
        </h1>
        {plan && <p className="lede">{plan.subtitle}</p>}
      </header>

      <div className="home-grid">
        <div className="home-main">
          {plan ? (
            <>
              <div className="section-head">
                <h2>{plan.title}</h2>
                <span className="spacer" />
                <a href="#/settings">Change style</a>
              </div>
              <ol className="plan-list">
                {plan.blocks.map((b, i) => {
                  const { label, Icon } = BLOCK[b.kind];
                  const inner = (
                    <>
                      <span className="plan-time num">{b.done ? 'Done' : b.minutes > 0 ? `${b.minutes} min` : ''}</span>
                      <span className="plan-body">
                        <span className="plan-kind">
                          <Icon className="icon" aria-hidden /> {label}
                        </span>
                        <span className="plan-title">{b.title}</span>
                        <span className="plan-reason">{b.reason}</span>
                      </span>
                      {b.href && !b.done && <ArrowRight className="icon plan-go" aria-hidden />}
                    </>
                  );
                  return (
                    <li key={i} className={b.done ? 'done' : ''}>
                      {b.href && !b.done ? <a href={b.href}>{inner}</a> : <div>{inner}</div>}
                    </li>
                  );
                })}
              </ol>
            </>
          ) : (
            next && (
              <>
                <div className="section-head">
                  <h2>{next.status === 'in-progress' ? 'Pick up where you left off' : 'Up next'}</h2>
                </div>
                <ol className="plan-list">
                  <li>
                    <a href={`#/lesson/${next.concept.lessonId}`}>
                      <span className="plan-time" />
                      <span className="plan-body">
                        <span className="plan-title">{next.concept.title}</span>
                        <span className="plan-reason">Choose a schedule style in Settings to get a plan for each night.</span>
                      </span>
                      <ArrowRight className="icon plan-go" aria-hidden />
                    </a>
                  </li>
                </ol>
              </>
            )
          )}
          <p className="home-links small">
            {reviewDue > 0 && !plan?.blocks.some((b) => b.kind === 'review' || b.kind === 'mixed-review') && (
              <a href="#/review">
                {reviewDue} review card{reviewDue === 1 ? '' : 's'} due
              </a>
            )}
            {placementLeft.length > 0 && <a href="#/placement">Already know some of this? Take the placement check</a>}
            <a href="#/studio">Open Math Studio</a>
          </p>
        </div>

        <aside className="rail">
          {needsBackup && (
            <div className="rail-block rail-warn">
              <strong>Back up your progress</strong>
              <p className="small muted">It's been a week. It takes five seconds.</p>
              <a href="#/settings">Export a backup</a>
            </div>
          )}
          {settings.gamification && <ProgressPanel />}
          {settings.sidekick && (
            <SidekickSays>
              {next ? `I'd start with "${next.concept.title}".` : 'You finished every lesson so far! More are on the way.'}
            </SidekickSays>
          )}
          <div className="rail-block">
            <span className="eyebrow">This semester</span>
            {courses.length ? (
              <ul className="rail-list">
                {courses.map((c) => (
                  <li key={c.id}>{c.title}</li>
                ))}
              </ul>
            ) : (
              <p className="small muted">No courses added.</p>
            )}
            <a href="#/settings" className="small">
              Edit courses
            </a>
          </div>
          <div className="rail-block">
            <span className="eyebrow">Schedule style</span>
            {style ? <p className="small">{style.name}: {style.tagline.toLowerCase()}.</p> : <p className="small muted">Not chosen yet.</p>}
            <a href="#/settings" className="small">
              {style ? 'Change' : 'Answer 4 quick questions'}
            </a>
          </div>
        </aside>
      </div>

      <section className="section">
        <div className="section-head">
          <h2>Skill Map</h2>
          <span className="spacer" />
          <span className="muted small">Arrows point from what you need first</span>
        </div>
        <SkillMap />
      </section>
    </>
  );
}
