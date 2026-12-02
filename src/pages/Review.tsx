/**
 * REVIEW SESSION — up to 10 due cards, mixed across topics.
 * Quiz cards: pick an answer. Problem cards: fresh numbers, solve with hints.
 * A problem counts as "remembered" only if solved on the first try.
 */
import { useEffect, useMemo, useState } from 'react';
import { loadLesson } from '@/content';
import type { Lesson } from '@/content/schema';
import { useLearner, useStore } from '@/state/store';
import type { ProblemProgress } from '@/state/types';
import { dueCards, parseCardId, today } from '@/review/srs';
import { ProblemCard, freshProblemProgress } from '@/lessons/ProblemCard';
import { RichText } from '@/lessons/Tex';
import { SidekickSays } from '@/components/Volta';

export default function Review() {
  const learner = useLearner();
  const recordReview = useStore((s) => s.recordReview);
  // Freeze the list of cards when the session starts, so it doesn't change as she answers.
  const [session] = useState(() => dueCards(learner.progress.review, today()));
  const [lessons, setLessons] = useState<Record<string, Lesson>>({});
  const [i, setI] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [graded, setGraded] = useState<boolean | null>(null);

  useEffect(() => {
    const ids = [...new Set(session.map((c) => parseCardId(c).lessonId))];
    void Promise.all(ids.map((id) => loadLesson(id))).then((ls) =>
      setLessons(Object.fromEntries(ls.filter(Boolean).map((l) => [l!.id, l!]))),
    );
  }, [session]);

  const nextDue = useMemo(() => {
    const dates = Object.values(learner.progress.review).map((c) => c.due).filter((d) => d > today()).sort();
    return dates[0];
  }, [learner.progress.review]);

  if (session.length === 0)
    return (
      <div className="card stack">
        <h1>Review</h1>
        <p>Nothing to review right now. 🎉</p>
        <p className="muted">
          {Object.keys(learner.progress.review).length === 0
            ? 'Finish a lesson and its questions will come back here over the next days and weeks, just before you would forget them.'
            : `Next review: ${nextDue ?? 'soon'}.`}
        </p>
      </div>
    );

  if (i >= session.length) {
    const right = results.filter(Boolean).length;
    return (
      <div className="card stack">
        <h1>Review done</h1>
        <p>
          You remembered <strong>{right} of {results.length}</strong>. The ones you missed will come back tomorrow; the rest move further out.
        </p>
        {learner.settings.sidekick && <SidekickSays mood="cheer">Mistakes in review are the most useful ones — that's your brain getting stronger.</SidekickSays>}
        <a className="btn primary-link" href="#/">
          Back home
        </a>
      </div>
    );
  }

  const ref = parseCardId(session[i]);
  const lesson = lessons[ref.lessonId];
  const finish = (correct: boolean) => {
    recordReview(session[i], correct);
    setGraded(correct);
  };
  const next = () => {
    setResults((r) => [...r, graded ?? false]);
    setGraded(null);
    setI(i + 1);
  };

  return (
    <div className="stack">
      <div className="row">
        <h1 style={{ margin: 0 }}>Review</h1>
        <span className="spacer" />
        <span className="pill">
          {i + 1} / {session.length}
        </span>
      </div>
      {!lesson ? (
        <p className="muted">Loading…</p>
      ) : (
        <>
          <p className="muted small" style={{ margin: 0 }}>
            From: <a href={`#/lesson/${lesson.id}`}>{lesson.title}</a>
          </p>
          {ref.kind === 'quiz' ? (
            <QuizCard key={session[i]} lesson={lesson} qid={ref.itemId} onGraded={finish} />
          ) : (
            <ProblemReview key={session[i]} lesson={lesson} pid={ref.itemId} onGraded={finish} />
          )}
          {graded !== null && (
            <div className="row">
              <span className={graded ? 'feedback good' : 'feedback try'} style={{ margin: 0 }}>
                {graded ? 'Remembered ✓ — this card moves further out.' : "This one comes back tomorrow. That's how it sticks."}
              </span>
              <span className="spacer" />
              <button className="primary" onClick={next} autoFocus>
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function QuizCard({ lesson, qid, onGraded }: { lesson: Lesson; qid: string; onGraded: (ok: boolean) => void }) {
  const q = lesson.quiz.find((x) => x.id === qid);
  const [chosen, setChosen] = useState<number | null>(null);
  if (!q) return <p>This question no longer exists.</p>;
  return (
    <fieldset className="card" style={{ margin: 0 }}>
      <legend className="quiz-q">
        <RichText text={q.question} />
      </legend>
      {q.choices.map((c, i) => (
        <label key={i} className={`toggle quiz-choice ${chosen === null ? '' : i === q.correctIndex ? 'correct' : i === chosen ? 'chosen-wrong' : ''}`}>
          <input
            type="radio"
            name={q.id}
            disabled={chosen !== null}
            checked={chosen === i}
            onChange={() => {
              setChosen(i);
              onGraded(i === q.correctIndex);
            }}
          />
          <span>
            <RichText text={c} />
          </span>
        </label>
      ))}
      {chosen !== null && (
        <div className="feedback">
          <RichText text={q.explanation} />
        </div>
      )}
    </fieldset>
  );
}

function ProblemReview({ lesson, pid, onGraded }: { lesson: Lesson; pid: string; onGraded: (ok: boolean) => void }) {
  const problem = lesson.yourTurn.find((p) => p.id === pid);
  const [progress, setProgress] = useState<ProblemProgress>(freshProblemProgress);
  const [done, setDone] = useState(false);
  if (!problem) return <p>This problem no longer exists.</p>;
  const onChange = (p: ProblemProgress) => {
    setProgress(p);
    if (done) return;
    if (p.solved) {
      setDone(true);
      onGraded(p.wrong === 0 && !p.revealed);
    } else if (p.revealed || p.wrong >= 3) {
      setDone(true);
      onGraded(false);
    }
  };
  return <ProblemCard problem={problem} index={0} progress={progress} onChange={onChange} />;
}
