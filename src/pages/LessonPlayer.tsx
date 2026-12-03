/**
 * LESSON PLAYER — every lesson follows the same 9 parts:
 *   1 Hook · 2 Big picture (animated explainer) · 3 Analogy · 4 Play & the maths
 *   5 Worked example · 6 Your turn · 7 Real world · 8 Go deeper (videos) · 9 Quick check
 * Your place, your answers and your random numbers are saved as you go.
 */
import { ExternalLink } from 'lucide-react';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { concepts, loadExplainer, loadLesson, tracks } from '@/content';
import type { Explainer, Lesson } from '@/content/schema';
import { emptyLessonProgress, useLearner, useLessonProgress, useStore } from '@/state/store';
import type { ProblemProgress } from '@/state/types';
import { widgets } from '@/widgets/registry';
import { ExplainerPlayer } from '@/explainers/ExplainerPlayer';
import { RichText } from '@/lessons/Tex';
import { StepList } from '@/lessons/StepList';
import { ProblemCard } from '@/lessons/ProblemCard';
import { QuickCheck, quizScore } from '@/lessons/QuickCheck';
import { SidekickSays } from '@/components/Volta';
import { navigate } from '@/router';
import { cardsForLesson } from '@/review/srs';

const SECTIONS = ['Hook', 'Big picture', 'Analogy', 'Play & the maths', 'Worked example', 'Your turn', 'Real world', 'Go deeper', 'Quick check'];

export default function LessonPlayer({ lessonId }: { lessonId: string }) {
  const [lesson, setLesson] = useState<Lesson | null | undefined>(undefined);
  const [explainer, setExplainer] = useState<Explainer | undefined>();

  useEffect(() => {
    let alive = true;
    loadLesson(lessonId).then(async (l) => {
      if (!alive) return;
      setLesson(l ?? null);
      if (l) setExplainer(await loadExplainer(l.explainerId));
    });
    return () => {
      alive = false;
    };
  }, [lessonId]);

  if (lesson === undefined) return <p className="muted">Loading lesson…</p>;
  if (lesson === null)
    return (
      <div className="card">
        <h1>Lesson not found</h1>
        <p>
          <a href="#/">Back to the Skill Map</a>
        </p>
      </div>
    );
  return <LessonBody lesson={lesson} explainer={explainer} />;
}

function LessonBody({ lesson, explainer }: { lesson: Lesson; explainer?: Explainer }) {
  const progress = useLessonProgress(lesson.id) ?? emptyLessonProgress();
  const updateLesson = useStore((s) => s.updateLesson);
  const completeLesson = useStore((s) => s.completeLesson);
  const learner = useLearner();
  const section = Math.min(progress.section, SECTIONS.length - 1);
  const [scope, setScope] = useState<Record<string, number>>({});
  const onValues = useCallback((v: Record<string, number>) => setScope(v), []);

  // Mark as started the first time it's opened.
  useEffect(() => {
    if (progress.status === 'not-started') updateLesson(lesson.id, (p) => ({ ...p, status: 'in-progress' }));
  }, [lesson.id, progress.status, updateLesson]);

  const goTo = (i: number) => {
    updateLesson(lesson.id, (p) => ({ ...p, section: i }));
    window.scrollTo({ top: 0 });
  };

  const unmetPrereqs = lesson.prerequisites
    .map((id) => concepts.find((c) => c.id === id))
    .filter((c) => c?.lessonId && learner.progress.lessons[c.lessonId]?.status !== 'done');

  // One stable save function per problem (so cards don't re-save on every redraw).
  const saveProblem = useMemo(
    () =>
      Object.fromEntries(
        lesson.yourTurn.map((p) => [
          p.id,
          (pp: ProblemProgress) => updateLesson(lesson.id, (lp) => ({ ...lp, problems: { ...lp.problems, [p.id]: pp } })),
        ]),
      ),
    [lesson, updateLesson],
  );

  const solved = lesson.yourTurn.filter((p) => progress.problems[p.id]?.solved).length;
  const score = quizScore(lesson.quiz, progress.quiz);
  const Widget = widgets[lesson.widget.component];
  const trackName = tracks.find((t) => t.id === lesson.track)?.name ?? `Track ${lesson.track}`;

  const body = (() => {
    switch (section) {
      case 0:
        return (
          <>
            <div className="hook">
              <RichText text={lesson.hook} />
            </div>
            {unmetPrereqs.length > 0 && (
              <p className="note small">
                Recommended first: {unmetPrereqs.map((c) => c!.title).join(', ')}. You can still carry on.
              </p>
            )}
            <p className="muted small">About {lesson.estimatedMinutes} minutes · you can stop any time; your place is saved.</p>
          </>
        );
      case 1:
        return explainer ? <ExplainerPlayer explainer={explainer} /> : <p className="muted">Loading explainer…</p>;
      case 2:
        return <RichText text={lesson.analogy} />;
      case 3:
        return (
          <div className="play-and-maths">
            <div className="play-widget">
              <Suspense fallback={<p className="muted">Loading…</p>}>{Widget ? <Widget props={lesson.widget.props} onValues={onValues} /> : <p>Missing widget.</p>}</Suspense>
            </div>
            <div className="play-maths">
              <h3>The maths, step by step</h3>
              <p className="muted small">Numbers update live as you play with it. The principle behind each step is in (brackets).</p>
              <StepList steps={lesson.mathSteps} scope={scope} />
            </div>
          </div>
        );
      case 4:
        return (
          <>
            <RichText text={lesson.workedExample.prompt} />
            <StepList steps={lesson.workedExample.steps} />
            <div className="feedback good">
              <RichText text={lesson.workedExample.answer} />
            </div>
          </>
        );
      case 5:
        return (
          <div className="stack">
            <p>
              Your turn. Each problem has its own numbers. Wrong answers unlock hints one at a time. The full solution appears after 3
              tries, or if you tap "Show me".
            </p>
            {lesson.yourTurn.map((p, i) => (
              <ProblemCard
                key={p.id}
                problem={p}
                index={i}
                progress={progress.problems[p.id]}
                onChange={saveProblem[p.id]}
              />
            ))}
          </div>
        );
      case 6:
        return (
          <div className="real-world">
            <div>
              <span className="eyebrow">Robotics</span>
              <RichText text={lesson.realWorld.robotics} />
            </div>
            <div>
              <span className="eyebrow">Power & energy</span>
              <RichText text={lesson.realWorld.power} />
            </div>
            <div>
              <span className="eyebrow">Motorsport</span>
              <RichText text={lesson.realWorld.motorsport} />
            </div>
          </div>
        );
      case 7:
        return <GoDeeper lesson={lesson} />;
      default:
        return (
          <>
            <QuickCheck
              questions={lesson.quiz}
              answers={progress.quiz}
              onAnswer={(id, choice) => updateLesson(lesson.id, (lp) => ({ ...lp, quiz: { ...lp.quiz, [id]: choice } }))}
            />
            {score.answered === score.total && (
              <div className="card stack">
                <h3>{progress.status === 'done' ? 'Lesson complete ✓' : 'All done!'}</h3>
                <p>
                  Quick check: <strong>{score.correct} / {score.total}</strong> · Your-turn problems solved:{' '}
                  <strong>
                    {solved} / {lesson.yourTurn.length}
                  </strong>
                </p>
                {solved < lesson.yourTurn.length && (
                  <p className="muted small">Tip: solving all the problems (even with hints) is what makes this stick. You can go back any time.</p>
                )}
                {learner.settings.sidekick && progress.status === 'done' && (
                  <SidekickSays mood="cheer">Nice work! On to the next one?</SidekickSays>
                )}
                <div className="row">
                  {progress.status !== 'done' ? (
                    <button
                      className="primary"
                      onClick={() => completeLesson(lesson.id, cardsForLesson(lesson))}
                    >
                      Finish lesson
                    </button>
                  ) : (
                    <button className="primary" onClick={() => navigate('/')}>
                      Back to the Skill Map
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        );
    }
  })();

  return (
    <div className="lesson">
      <nav className="lesson-nav" aria-label="Lesson sections">
        <a href="#/" className="small back-link">
          ← Home
        </a>
        <ol>
          {SECTIONS.map((s, i) => (
            <li key={s}>
              <button aria-current={i === section ? 'step' : undefined} onClick={() => goTo(i)}>
                <span className="sec-num">{i < section ? '✓' : i + 1}</span> {s}
                {i === 5 && <span className="muted small"> {solved}/{lesson.yourTurn.length}</span>}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <article className="lesson-main">
        <span className="eyebrow">
          {trackName} · Term {lesson.term}
          {progress.status === 'done' && ' · Completed'}
        </span>
        <h1>{lesson.title}</h1>
        <div className="lesson-progress" aria-hidden>
          {SECTIONS.map((_, i) => (
            <span key={i} className={i < section ? 'past' : i === section ? 'now' : ''} />
          ))}
        </div>
        <h2 className="section-title">
          <span className="num">{String(section + 1).padStart(2, '0')}</span> {SECTIONS[section]}
        </h2>
        <div className="stack">{body}</div>
        <div className="row lesson-footer">
          <button onClick={() => goTo(section - 1)} disabled={section === 0}>
            ← Back
          </button>
          <span className="spacer" />
          {section < SECTIONS.length - 1 && (
            <button className="primary" onClick={() => goTo(section + 1)}>
              Next: {SECTIONS[section + 1]} →
            </button>
          )}
        </div>
      </article>
    </div>
  );
}

function GoDeeper({ lesson }: { lesson: Lesson }) {
  const links = useLearner().progress.videoLinks;
  const setVideoLink = useStore((s) => s.setVideoLink);
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  return (
    <div className="stack">
      <p>Want more? These searches find good videos on this topic. They need internet.</p>
      {lesson.videos.map((v, i) => {
        const key = `${lesson.id}:${i}`;
        const pasted = links[key];
        const href = pasted ?? `https://www.youtube.com/results?search_query=${encodeURIComponent(v.searchQuery)}`;
        return (
          <div key={key} className="video-row">
            <div className="row">
              <div style={{ flex: 1 }}>
                <strong>{v.topic}</strong>
                <br />
                <span className="muted small">
                  {v.channel} · {pasted ? 'your saved link' : 'YouTube search'}
                </span>
              </div>
              <a className="btn" href={href} target="_blank" rel="noopener noreferrer">
                Open <ExternalLink className="icon" aria-hidden />
              </a>
              <button onClick={() => (setEditing(editing === i ? null : i), setDraft(pasted ?? ''))}>
                {pasted ? 'Change link' : 'Paste a link'}
              </button>
            </div>
            {editing === i && (
              <form
                className="row"
                style={{ marginTop: 8 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  const url = draft.trim();
                  if (url && !/^https:\/\/(www\.)?(youtube\.com|youtu\.be|m\.youtube\.com)\//.test(url)) {
                    alert('Please paste a YouTube link starting with https://');
                    return;
                  }
                  setVideoLink(key, url);
                  setEditing(null);
                }}
              >
                <input type="text" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" style={{ flex: 1 }} />
                <button type="submit" className="primary">
                  Save
                </button>
                {pasted && (
                  <button type="button" onClick={() => (setVideoLink(key, ''), setEditing(null))}>
                    Use search again
                  </button>
                )}
              </form>
            )}
          </div>
        );
      })}
    </div>
  );
}
