/**
 * PLACEMENT CHECK — skip what you already know.
 * Pick a track; answer the quick-check questions of its lessons. A lesson you
 * get completely right is marked as known ("placed out"): it counts as done,
 * unlocks what depends on it, and still comes back in review now and then.
 */
import { useEffect, useState } from 'react';
import { concepts, loadLesson, tracks } from '@/content';
import type { Lesson, TrackId } from '@/content/schema';
import { useLearner, useStore } from '@/state/store';
import { cardsForLesson } from '@/review/srs';
import { RichText } from '@/lessons/Tex';

const tracksWithLessons = tracks.filter((t) => concepts.some((c) => c.track === t.id && c.lessonId));

export default function Placement() {
  const learner = useLearner();
  const [track, setTrack] = useState<TrackId>(tracksWithLessons[0]?.id ?? 'M');
  return (
    <div className="stack">
      <h1>Placement check</h1>
      <p>
        Already know some of this? Answer the questions for a track. Get every question for a lesson right and you can skip it. Guess
        honestly — skipping something you don't really know only makes later lessons harder.
      </p>
      <div className="segmented" role="tablist">
        {tracksWithLessons.map((t) => (
          <button key={t.id} role="tab" aria-pressed={track === t.id} onClick={() => setTrack(t.id)}>
            {t.short} {learner.progress.placementDone.includes(t.id) && '✓'}
          </button>
        ))}
      </div>
      <TrackCheck key={track} track={track} />
    </div>
  );
}

function TrackCheck({ track }: { track: TrackId }) {
  const learner = useLearner();
  const completeLesson = useStore((s) => s.completeLesson);
  const markPlacementDone = useStore((s) => s.markPlacementDone);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const ids = concepts.filter((c) => c.track === track && c.lessonId).map((c) => c.lessonId!);
    void Promise.all(ids.map(loadLesson)).then((ls) => setLessons(ls.filter(Boolean) as Lesson[]));
  }, [track]);

  const todo = lessons.filter((l) => learner.progress.lessons[l.id]?.status !== 'done');
  const key = (l: Lesson, qid: string) => `${l.id}:${qid}`;
  const allAnswered = todo.every((l) => l.quiz.every((q) => answers[key(l, q.id)] !== undefined));
  const passed = todo.filter((l) => l.quiz.every((q) => answers[key(l, q.id)] === q.correctIndex));

  if (lessons.length === 0) return <p className="muted">Loading…</p>;
  if (todo.length === 0 && !submitted) return <p className="card">You've already finished every lesson in this track so far. ✓</p>;

  return (
    <div className="stack">
      {todo.map((l) => (
        <section key={l.id} className="card stack">
          <h2 style={{ margin: 0 }}>{l.title}</h2>
          {l.quiz.map((q, qi) => {
            const k = key(l, q.id);
            const chosen = answers[k];
            return (
              <fieldset key={q.id} style={{ border: 'none', padding: 0, margin: 0 }}>
                <legend className="quiz-q">
                  {qi + 1}. <RichText text={q.question} />
                </legend>
                {q.choices.map((c, i) => (
                  <label
                    key={i}
                    className={`toggle quiz-choice ${!submitted ? '' : i === q.correctIndex ? 'correct' : i === chosen ? 'chosen-wrong' : ''}`}
                  >
                    <input type="radio" name={k} disabled={submitted} checked={chosen === i} onChange={() => setAnswers({ ...answers, [k]: i })} />
                    <span>
                      <RichText text={c} />
                    </span>
                  </label>
                ))}
                <label className="toggle quiz-choice small muted">
                  <input type="radio" name={k} disabled={submitted} checked={chosen === -1} onChange={() => setAnswers({ ...answers, [k]: -1 })} />
                  <span>I don't know yet</span>
                </label>
              </fieldset>
            );
          })}
          {submitted && (
            <p className={passed.includes(l) ? 'feedback good' : 'feedback'}>
              {passed.includes(l) ? '✓ All right — you can skip this lesson.' : 'Not all right — this lesson is worth doing.'}
            </p>
          )}
        </section>
      ))}
      {!submitted ? (
        <button className="primary" disabled={!allAnswered} onClick={() => setSubmitted(true)}>
          {allAnswered ? 'See my results' : 'Answer every question (or pick "I don\'t know yet")'}
        </button>
      ) : (
        <div className="card stack">
          <p>
            You can skip <strong>{passed.length}</strong> of {todo.length} lessons in this track.
          </p>
          <div className="row">
            {passed.length > 0 && (
              <button
                className="primary"
                onClick={() => {
                  for (const l of passed) completeLesson(l.id, cardsForLesson(l), { placedOut: true, box: 2 });
                  markPlacementDone(track);
                  setSubmitted(false);
                  setAnswers({});
                }}
              >
                Mark {passed.length} as known
              </button>
            )}
            <button
              onClick={() => {
                markPlacementDone(track);
                window.location.hash = '/';
              }}
            >
              {passed.length ? "No thanks, I'll do them all" : 'Back to the Skill Map'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
