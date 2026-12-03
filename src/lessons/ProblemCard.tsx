import { useEffect, useState } from 'react';
import type { Problem } from '@/content/schema';
import type { ProblemProgress } from '@/state/types';
import { checkAnswer, displayUnit, fillTemplate, generateParams, type CheckResult } from './check';
import { StepList } from './StepList';
import { RichText } from './Tex';
import { useSettings } from '@/state/store';
import { SidekickSays } from '@/components/Volta';
import { sidekickLine } from '@/gamification/sidekickLines';

const MAX_TRIES = 3;
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

export function freshProblemProgress(): ProblemProgress {
  return { seed: newSeed(), wrong: 0, solved: false, revealed: false, solvedCount: 0, lastInput: '' };
}

interface Props {
  problem: Problem;
  index: number;
  progress: ProblemProgress | undefined;
  onChange: (p: ProblemProgress) => void;
  /** Called on a correct answer (the gamification layer hooks in here in Phase 1b). */
  onSolved?: () => void;
}

/**
 * One "Your turn" problem.
 * Hint ladder: each wrong attempt reveals the next, more specific hint.
 * The full solution appears only after 3 wrong attempts, or if she taps "Show me".
 */
export function ProblemCard({ problem, index, progress, onChange, onSolved }: Props) {
  // Pick this problem's numbers ONCE, and save them straight away, so the
  // numbers shown are always the numbers checked (and survive a reload).
  const [initial] = useState(freshProblemProgress);
  const p = progress ?? initial;
  useEffect(() => {
    if (!progress) onChange(initial);
  }, [progress, initial, onChange]);
  const params = generateParams(problem, p.seed);
  const [input, setInput] = useState(p.lastInput);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [confirmShow, setConfirmShow] = useState(false);
  const { sidekick } = useSettings();

  const save = (patch: Partial<ProblemProgress>) => onChange({ ...p, ...patch });
  const hintsShown = Math.min(p.wrong, problem.hints.length);
  const showSolution = p.revealed || p.wrong >= MAX_TRIES;

  const submit = () => {
    const r = checkAnswer(problem, params, input);
    setResult(r);
    if (r.status === 'invalid') return save({ lastInput: input }); // doesn't count as a try
    if (r.status === 'correct') {
      save({ solved: true, solvedCount: p.solvedCount + (p.solved ? 0 : 1), lastInput: input });
      onSolved?.();
    } else {
      save({ wrong: p.wrong + 1, lastInput: input });
    }
  };

  const newNumbers = () => {
    onChange({ ...freshProblemProgress(), solvedCount: p.solvedCount });
    setInput('');
    setResult(null);
    setConfirmShow(false);
  };

  return (
    <div className={`card problem ${p.solved ? 'is-solved' : ''}`}>
      <div className="row">
        <h3 style={{ margin: 0 }}>Problem {index + 1}</h3>
        <span className="spacer" />
        {p.solvedCount > 0 && <span className="pill">Solved {p.solvedCount}×</span>}
      </div>
      <RichText text={fillTemplate(problem.prompt, params)} />

      {!p.solved && !showSolution && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <label className="field" style={{ flex: '1 1 220px' }}>
            Your answer {problem.unit ? <span className="muted small">(include the unit, e.g. {displayUnit(problem.unit)})</span> : <span className="muted small">(a number, no unit)</span>}
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" spellCheck={false} inputMode="text" />
          </label>
          <button type="submit" className="primary" style={{ alignSelf: 'flex-end' }}>
            Check
          </button>
        </form>
      )}

      {result?.status === 'invalid' && <p className="feedback info">{result.message}</p>}
      {p.solved && (
        <p className="feedback good">
          ✓ Correct! {result?.status === 'correct' && <span className="muted small">(you typed {input})</span>}
        </p>
      )}
      {result?.status === 'wrong' && !p.solved && (
        <div className="feedback try">
          <strong>Not quite — that's useful data.</strong> {result.diagnosis ?? ''}{' '}
          {!showSolution && <span className="muted small">Attempt {p.wrong} of {MAX_TRIES} on these numbers.</span>}
        </div>
      )}

      {sidekick && result && result.status !== 'invalid' && (
        <SidekickSays mood={p.solved ? 'cheer' : 'thinking'}>
          {sidekickLine(p.solved ? 'correct' : showSolution ? 'revealed' : 'wrong', p.seed + p.wrong)}
        </SidekickSays>
      )}

      {hintsShown > 0 && !p.solved && (
        <div className="hints">
          {problem.hints.slice(0, hintsShown).map((h, i) => (
            <div key={i} className="hint">
              <strong>Hint {i + 1}:</strong> <RichText text={fillTemplate(h, params)} />
            </div>
          ))}
        </div>
      )}

      {showSolution && (
        <div className="solution">
          <h4>Full solution</h4>
          <StepList steps={problem.solution} scope={params} />
          <p className="muted small">Now try the same problem with new numbers — that's where it sticks.</p>
        </div>
      )}

      <div className="row">
        {!p.solved && !showSolution && (
          <>
            {confirmShow ? (
              <>
                <span className="small">
                  {hintsShown < problem.hints.length ? 'Sure? There are still hints left — one more try often does it.' : 'Sure?'}
                </span>
                <button onClick={() => save({ revealed: true })}>Yes, show me</button>
                <button onClick={() => setConfirmShow(false)}>I'll keep trying</button>
              </>
            ) : (
              <button onClick={() => setConfirmShow(true)}>Show me</button>
            )}
          </>
        )}
        {(p.solved || showSolution) && (
          <button className={p.solved ? '' : 'primary'} onClick={newNumbers}>
            Try with new numbers
          </button>
        )}
      </div>
    </div>
  );
}
