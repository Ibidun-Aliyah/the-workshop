import { scheduleQuestions, scheduleStyles } from '@/content';
import { recommendSchedule } from '@/schedule/recommend';
import { useSettings, useStore } from '@/state/store';

/**
 * A few quick questions → a suggested schedule style.
 * She can always pick a different style than the one suggested.
 */
const nameOf = (id: string) => scheduleStyles.find((s) => s.id === id)?.name ?? id;

export function ScheduleQuiz() {
  const settings = useSettings();
  const update = useStore((s) => s.updateSettings);
  const answers = settings.scheduleAnswers;
  const answeredAll = scheduleQuestions.every((q) => answers[q.id] !== undefined);
  const rec = answeredAll ? recommendSchedule(scheduleStyles, scheduleQuestions, answers) : null;

  return (
    <div className="stack">
      {scheduleQuestions.map((q) => (
        <fieldset key={q.id} className="card" style={{ margin: 0 }}>
          <legend style={{ fontWeight: 700, padding: '0 4px' }}>{q.question}</legend>
          {q.options.map((o, i) => (
            <label key={i} className="toggle">
              <input
                type="radio"
                name={q.id}
                checked={answers[q.id] === i}
                onChange={() => update({ scheduleAnswers: { ...answers, [q.id]: i } })}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </fieldset>
      ))}

      {rec && (
        <p>
          {rec.ranking[1] && rec.ranking[1].score === rec.score ? (
            <>
              <strong>It's a tie</strong> between {nameOf(rec.ranking[0].styleId)} and {nameOf(rec.ranking[1].styleId)} — both fit you.
              Pick whichever feels right; you can switch any time in Settings.
            </>
          ) : (
            <>
              <strong>Suggested:</strong> {nameOf(rec.styleId)}
            </>
          )}{' '}
          <span className="muted small">(scores: {rec.ranking.map((r) => `${nameOf(r.styleId)} ${r.score}`).join(' · ')})</span>
        </p>
      )}

      <div className="grid">
        {scheduleStyles.map((st) => (
          <button
            key={st.id}
            className="theme-option"
            aria-pressed={settings.scheduleStyle === st.id}
            onClick={() => update({ scheduleStyle: st.id })}
          >
            <strong>
              {st.name} {rec && rec.ranking.some((r) => r.styleId === st.id && r.score === rec.score) && <span className="pill">Suggested</span>}
            </strong>
            <span className="small">{st.tagline}</span>
            <span className="muted small">{st.description}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
