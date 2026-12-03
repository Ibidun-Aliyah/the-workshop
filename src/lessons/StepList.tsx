import type { SolutionStep } from '@/content/schema';
import { fillTemplate } from './check';
import { RichText, Tex } from './Tex';

/**
 * Step-by-step maths. Each step shows the maths, then the principle used in
 * brackets — e.g.  cos θ2 = 0.1875   (law of cosines).
 * `scope` fills in live numbers ({name} and [[expr]] templates).
 */
export function StepList({ steps, scope = {} }: { steps: SolutionStep[]; scope?: Record<string, number> }) {
  return (
    <ol className="steps">
      {steps.map((s, i) => (
        <li key={i} className="step">
          <div className="step-math">
            <Tex math={fillTemplate(s.math, scope, { math: true })} block />
            <span className="principle">({s.principle})</span>
          </div>
          {s.note && (
            <div className="step-note muted small">
              <RichText text={fillTemplate(s.note, scope)} />
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
