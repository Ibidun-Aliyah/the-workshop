import type { QuizQuestion } from '@/content/schema';
import { RichText } from './Tex';

/** End-of-lesson quick check. Answers are saved; explanations show after answering. */
export function QuickCheck({
  questions,
  answers,
  onAnswer,
}: {
  questions: QuizQuestion[];
  answers: Record<string, number>;
  onAnswer: (id: string, choice: number) => void;
}) {
  return (
    <div className="stack">
      {questions.map((q, qi) => {
        const chosen = answers[q.id];
        const answered = chosen !== undefined;
        return (
          <fieldset key={q.id} className="card" style={{ margin: 0 }}>
            <legend className="quiz-q">
              {qi + 1}. <RichText text={q.question} />
            </legend>
            {q.choices.map((c, i) => {
              const state = !answered ? '' : i === q.correctIndex ? 'correct' : i === chosen ? 'chosen-wrong' : '';
              return (
                <label key={i} className={`toggle quiz-choice ${state}`}>
                  <input type="radio" name={q.id} checked={chosen === i} disabled={answered} onChange={() => onAnswer(q.id, i)} />
                  <span>
                    <RichText text={c} />
                  </span>
                </label>
              );
            })}
            {answered && (
              <div className={`feedback ${chosen === q.correctIndex ? 'good' : 'try'}`}>
                <strong>{chosen === q.correctIndex ? '✓ Yes.' : 'Not this one.'}</strong> <RichText text={q.explanation} />
              </div>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}

export function quizScore(questions: QuizQuestion[], answers: Record<string, number>) {
  const answered = questions.filter((q) => answers[q.id] !== undefined);
  const correct = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  return { answered: answered.length, correct, total: questions.length };
}
