/**
 * MATH STUDIO — type equations, see them, play with them, solve them.
 *   - one line per equation;  y = …  plots,  … = …  solves for x
 *   - every constant (a, b, k, R, …) gets a slider
 *   - save a set of slider values as a scenario and overlay it to compare
 *   - equations are solved step by step, then "Your turn" gives a similar one
 */
import { useMemo, useState } from 'react';
import { useLearner, useStore } from '@/state/store';
import { StepList } from '@/lessons/StepList';
import { Tex } from '@/lessons/Tex';
import { coefficients, derivativeTex, parseLine, sample, similarProblem, solveEquation, toTex, type Parsed, type Solution } from '@/studio/analyze';
import { StudioPlot, type Curve, type View } from '@/studio/StudioPlot';

const COLORS = ['var(--accent)', 'var(--accent-2)', 'var(--warning)', 'var(--success)', 'var(--danger)'];
const EXAMPLES = [
  { label: 'Sine wave', text: 'y = a*sin(b*x)' },
  { label: 'Quadratic', text: 'x^2 - 5x + 6 = 0' },
  { label: 'Two lines', text: 'y = 2x + 1\ny = -x + 4' },
  { label: 'Ohm’s law', text: 'y = V/x' },
  { label: 'cos x = x', text: 'cos(x) = x' },
];
const DEFAULT_VIEW: View = { x0: -10, x1: 10, y0: -7, y1: 7 };

export default function MathStudio() {
  const { studio } = useLearner().progress;
  const update = useStore((s) => s.updateStudio);
  const [draft, setDraft] = useState(studio.input || 'y = a*sin(b*x)');
  const [view, setView] = useState<View>(DEFAULT_VIEW);
  const [overlay, setOverlay] = useState<number[]>([]);
  const [scenarioName, setScenarioName] = useState('');

  const lines: Parsed[] = useMemo(() => draft.split('\n').filter((l) => l.trim()).map(parseLine), [draft]);
  const params = useMemo(() => [...new Set(lines.flatMap((l) => (l.kind === 'error' ? [] : l.params)))].sort(), [lines]);
  const values = Object.fromEntries(params.map((p) => [p, studio.values[p] ?? 1]));
  const setValue = (k: string, v: number) => update({ values: { ...studio.values, [k]: v } });

  const curves: Curve[] = [];
  const markers: { x: number; y: number; label: string }[] = [];
  const solutions: { line: Extract<Parsed, { kind: 'equation' }>; sol: Solution }[] = [];
  lines.forEach((l, i) => {
    if (l.kind === 'error') return;
    const color = COLORS[i % COLORS.length];
    curves.push({ pts: sample(l.expr, values, view.x0, view.x1), color, label: l.text });
    for (const si of overlay) {
      const sc = studio.scenarios[si];
      if (sc) curves.push({ pts: sample(l.expr, { ...values, ...sc.values }, view.x0, view.x1), color, dashed: true, label: `${l.text} (${sc.name})` });
    }
    if (l.kind === 'equation') {
      const sol = solveEquation(l, values);
      solutions.push({ line: l, sol });
      for (const r of sol.roots) markers.push({ x: r, y: 0, label: `x = ${Number(r.toPrecision(4))}` });
    }
  });

  const zoom = (f: number) => {
    const cx = (view.x0 + view.x1) / 2;
    const cy = (view.y0 + view.y1) / 2;
    setView({ x0: cx - ((cx - view.x0) * f), x1: cx + (view.x1 - cx) * f, y0: cy - (cy - view.y0) * f, y1: cy + (view.y1 - cy) * f });
  };
  const fitY = () => {
    const ys = curves.flatMap((c) => c.pts.map((p) => p[1])).filter(Number.isFinite).sort((a, b) => a - b);
    if (!ys.length) return;
    const lo = ys[Math.floor(ys.length * 0.02)];
    const hi = ys[Math.floor(ys.length * 0.98)];
    const pad = (hi - lo || 2) * 0.15;
    setView({ ...view, y0: lo - pad, y1: hi + pad });
  };

  return (
    <div className="studio">
      <div className="studio-input">
        <h1>Math Studio</h1>
        <label className="field">
          Equations — one per line. <span className="muted small">“y = …” plots; “… = …” solves for x. Other letters become sliders.</span>
          <textarea
            rows={4}
            value={draft}
            spellCheck={false}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => update({ input: draft })}
            className="num"
          />
        </label>
        <div className="examples small">
          <span className="muted">Try:</span>
          {EXAMPLES.map((ex) => (
            <button key={ex.label} className="link-btn" onClick={() => (setDraft(ex.text), update({ input: ex.text }))}>
              {ex.label}
            </button>
          ))}
        </div>
        <ul className="studio-lines">
          {lines.map((l, i) => (
            <li key={i}>
              <span className="swatch-dot" style={{ background: COLORS[i % COLORS.length] }} />
              {l.kind === 'error' ? (
                <span style={{ color: 'var(--danger)' }}>{l.message}</span>
              ) : l.kind === 'function' ? (
                <>
                  <Tex math={`y = ${toTex(l.expr)}`} />
                  {derivativeTex(l.expr) && (
                    <span className="muted small">
                      {' '}
                      — slope <Tex math={`\\tfrac{dy}{dx} = ${derivativeTex(l.expr)}`} /> (derivative)
                    </span>
                  )}
                </>
              ) : (
                <Tex math={`${toTex(l.lhs)} = ${toTex(l.rhs)}`} />
              )}
            </li>
          ))}
        </ul>

        {params.length > 0 && (
          <section className="stack">
            <h2>Constants</h2>
            {params.map((p) => (
              <label key={p} className="field">
                <span>
                  <span className="num">{p}</span> = <span className="num">{values[p].toFixed(2)}</span>
                </span>
                <input type="range" min={-10} max={10} step={0.05} value={values[p]} onChange={(e) => setValue(p, +e.target.value)} />
              </label>
            ))}
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                const name = scenarioName.trim() || `Scenario ${studio.scenarios.length + 1}`;
                update({ scenarios: [...studio.scenarios, { name, values }] });
                setScenarioName('');
              }}
            >
              <input type="text" placeholder="Scenario name" value={scenarioName} onChange={(e) => setScenarioName(e.target.value)} style={{ flex: 1 }} />
              <button type="submit">Save scenario</button>
            </form>
            {studio.scenarios.length > 0 && (
              <div className="stack" style={{ gap: 4 }}>
                {studio.scenarios.map((sc, i) => (
                  <div key={i} className="row small" style={{ gap: 8 }}>
                    <label className="toggle" style={{ padding: 0, flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={overlay.includes(i)}
                        onChange={(e) => setOverlay(e.target.checked ? [...overlay, i] : overlay.filter((x) => x !== i))}
                      />
                      <span>
                        {sc.name}{' '}
                        <span className="muted num">
                          ({Object.entries(sc.values).map(([k, v]) => `${k}=${Number(v.toFixed(2))}`).join(', ')})
                        </span>
                      </span>
                    </label>
                    <button className="link-btn" onClick={() => update({ values: { ...studio.values, ...sc.values } })}>
                      Load
                    </button>
                    <button
                      className="link-btn"
                      onClick={() => {
                        update({ scenarios: studio.scenarios.filter((_, j) => j !== i) });
                        setOverlay([]);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
                <p className="muted small" style={{ margin: 0 }}>
                  Ticked scenarios are drawn dashed, so you can compare them with the current sliders.
                </p>
              </div>
            )}
          </section>
        )}
      </div>

      <div className="studio-output">
        <div className="studio-plot-wrap">
          <StudioPlot curves={curves} view={view} markers={markers} />
          <div className="row small">
            <button onClick={() => zoom(0.7)}>Zoom in</button>
            <button onClick={() => zoom(1 / 0.7)}>Zoom out</button>
            <button onClick={fitY}>Fit height</button>
            <button onClick={() => setView(DEFAULT_VIEW)}>Reset</button>
          </div>
        </div>
        {solutions.map(({ line, sol }, i) => (
          <section key={i} className="stack">
            <h2>Solving {line.text}</h2>
            <StepList steps={sol.steps} />
            {(sol.method === 'linear' || sol.method === 'quadratic') && <YourTurn method={sol.method} />}
          </section>
        ))}
      </div>
    </div>
  );
}

/** A similar equation to solve yourself, with hints before the answer. */
function YourTurn({ method }: { method: 'linear' | 'quadratic' }) {
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 100000));
  const [input, setInput] = useState('');
  const [wrong, setWrong] = useState(0);
  const [state, setState] = useState<'open' | 'right' | 'shown'>('open');
  const eq = similarProblem(method, seed);
  const parsed = parseLine(eq);
  const sol = parsed.kind === 'equation' ? solveEquation(parsed, {}) : null;
  // Hints built from the equation's own numbers: bx + c = 0 or ax² + bx + c = 0 (after moving everything left).
  const { a, b, c } = parsed.kind === 'equation' ? coefficients(parsed.expr, {}) : { a: 0, b: 0, c: 0 };
  const hints =
    method === 'linear'
      ? [
          'Get the x term on its own: move the plain number to the other side.',
          'Subtract the constant from both sides, then divide both sides by the number in front of x.',
          `Moving everything left gives ${b}x ${c < 0 ? '−' : '+'} ${Math.abs(c)} = 0, so x = ${-c} ÷ ${b}.`,
        ]
      : [
          "It's in the form ax² + bx + c = 0, so the quadratic formula (or factorising) works.",
          'Find two numbers that multiply to c and add to b, or use x = (−b ± √(b² − 4ac)) / 2a.',
          `a = ${a}, b = ${b}, c = ${c}, so Δ = b² − 4ac = ${b * b - 4 * a * c}. Now use the formula.`,
        ];
  const check = () => {
    const nums = input.split(/[,;]|\band\b/).map((s) => Number(s.trim())).filter((n) => Number.isFinite(n));
    const roots = sol?.roots ?? [];
    const ok = nums.length > 0 && roots.every((r) => nums.some((n) => Math.abs(n - r) < 0.01)) && nums.every((n) => roots.some((r) => Math.abs(n - r) < 0.01));
    if (ok) setState('right');
    else setWrong(wrong + 1);
  };
  return (
    <div className="your-turn">
      <h3>Your turn</h3>
      <p>
        Solve <Tex math={parsed.kind === 'equation' ? `${toTex(parsed.lhs)} = ${toTex(parsed.rhs)}` : eq} />{' '}
        {method === 'quadratic' && <span className="muted small">(give both answers, separated by a comma)</span>}
      </p>
      {state === 'open' && wrong < 3 && (
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            check();
          }}
        >
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="x = …" style={{ flex: 1 }} />
          <button type="submit" className="primary">
            Check
          </button>
          <button type="button" onClick={() => setState('shown')}>
            Show me
          </button>
        </form>
      )}
      {state === 'right' && <p className="feedback good">✓ Correct.</p>}
      {state === 'open' && hints.slice(0, Math.min(wrong, 3)).map((h, i) => (
        <div key={i} className="hint">
          <strong>Hint {i + 1}:</strong> {h}
        </div>
      ))}
      {(state === 'shown' || wrong >= 3) && sol && <StepList steps={sol.steps} />}
      {(state !== 'open' || wrong >= 3) && (
        <button
          onClick={() => {
            setSeed(seed + 1);
            setInput('');
            setWrong(0);
            setState('open');
          }}
        >
          Another one
        </button>
      )}
    </div>
  );
}
