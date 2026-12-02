/**
 * INTUITION WIDGET: the two-link arm.
 *   mode "fk": move the joints (sliders or drag) → see where the hand goes.
 *   mode "ik": drag the target → see the joint angles the arm needs.
 * It reports live numbers (onValues) so the lesson's maths steps update as she plays.
 */
import { useEffect, useMemo, useState } from 'react';
import { deg, forwardKinematics, inverseKinematics, rad, reachLimits, type ElbowMode, type Point } from '@/lib/kinematics/twoLink';
import { ArmSvg } from './ArmSvg';

export interface WidgetProps {
  props?: Record<string, unknown>;
  onValues?: (scope: Record<string, number>) => void;
}

const round = (v: number, dp = 4) => Number(v.toFixed(dp));

export default function TwoLinkArmWidget({ props = {}, onValues }: WidgetProps) {
  const mode = (props.mode as 'fk' | 'ik') ?? 'fk';
  const [L1, setL1] = useState((props.L1 as number) ?? 0.12);
  const [L2, setL2] = useState((props.L2 as number) ?? 0.1);
  const lengthsEditable = Boolean(props.editableLengths);

  // FK state: joint angles in degrees
  const [t1d, setT1d] = useState((props.t1 as number) ?? 30);
  const [t2d, setT2d] = useState((props.t2 as number) ?? 45);
  // IK state: target in metres
  const [target, setTarget] = useState<Point>({ x: (props.x as number) ?? 0.15, y: (props.y as number) ?? 0.08 });
  const [elbow, setElbow] = useState<ElbowMode>('up');
  const [showGhost, setShowGhost] = useState(true);

  const ik = useMemo(() => inverseKinematics(L1, L2, target.x, target.y, elbow), [L1, L2, target, elbow]);
  const ghostSol = useMemo(
    () => inverseKinematics(L1, L2, target.x, target.y, elbow === 'up' ? 'down' : 'up'),
    [L1, L2, target, elbow],
  );

  // When IK is out of reach, point the straight arm at the target.
  const ikAngles = ik ? { t1: ik.t1, t2: ik.t2 } : { t1: Math.atan2(target.y, target.x), t2: 0 };
  const t1 = mode === 'fk' ? rad(t1d) : ikAngles.t1;
  const t2 = mode === 'fk' ? rad(t2d) : ikAngles.t2;
  const pose = forwardKinematics(L1, L2, t1, t2);

  // Live numbers for the maths steps.
  useEffect(() => {
    if (!onValues) return;
    const { min, max } = reachLimits(L1, L2);
    if (mode === 'fk') {
      onValues({
        L1,
        L2,
        t1: t1d,
        t2: t2d,
        t12: t1d + t2d,
        xe: pose.elbow.x,
        ye: pose.elbow.y,
        x: pose.hand.x,
        y: pose.hand.y,
        r: Math.hypot(pose.hand.x, pose.hand.y),
      });
    } else {
      const r2 = target.x ** 2 + target.y ** 2;
      onValues({
        L1,
        L2,
        x: round(target.x),
        y: round(target.y),
        r2,
        r: Math.sqrt(r2),
        rmin: min,
        rmax: max,
        reachable: ik ? 1 : 0,
        c2: (r2 - L1 * L1 - L2 * L2) / (2 * L1 * L2),
        t2: ik ? deg(ik.t2) : NaN,
        beta: ik ? deg(ik.steps.beta) : NaN,
        phi: deg(Math.atan2(target.y, target.x)),
        t1: ik ? deg(ik.t1) : NaN,
        sign: elbow === 'up' ? -1 : 1,
      });
    }
  }, [mode, L1, L2, t1d, t2d, target, elbow, ik, pose.elbow.x, pose.elbow.y, pose.hand.x, pose.hand.y, onValues]);

  const onDrag = (p: Point, part: 'elbow' | 'hand') => {
    if (mode === 'ik') {
      setTarget({ x: round(p.x, 3), y: round(p.y, 3) });
      return;
    }
    if (part === 'elbow') {
      setT1d(Math.round(deg(Math.atan2(p.y, p.x))));
    } else {
      // forearm points from elbow toward the pointer
      const a = Math.atan2(p.y - pose.elbow.y, p.x - pose.elbow.x);
      let rel = Math.round(deg(a) - t1d);
      rel = ((((rel + 180) % 360) + 360) % 360) - 180;
      setT2d(rel);
    }
  };

  return (
    <div className="widget stack">
      <div className="widget-canvas">
        <ArmSvg
          L1={L1}
          L2={L2}
          t1={t1}
          t2={t2}
          showReach={mode === 'ik'}
          showTriangle={mode === 'ik' && Boolean(ik)}
          target={mode === 'ik' ? target : null}
          targetBad={mode === 'ik' && !ik}
          ghost={mode === 'ik' && showGhost && ghostSol ? { t1: ghostSol.t1, t2: ghostSol.t2 } : null}
          onDrag={onDrag}
          label={mode === 'fk' ? 'Two-link arm: drag the elbow or hand to move the joints' : 'Two-link arm: drag the target cross'}
        />
      </div>
      <p className="muted small" style={{ margin: 0 }}>
        {mode === 'fk'
          ? 'Drag the elbow (turns the shoulder) or the hand (turns the elbow), or use the sliders. Grid squares are 5 cm.'
          : 'Drag anywhere to move the target ✚. The shaded ring is everywhere the hand can reach. Dashed = the other solution.'}
      </p>

      {mode === 'fk' ? (
        <div className="grid">
          <label className="field">
            <span>
              Shoulder θ1 = <span className="num">{t1d}°</span>
            </span>
            <input type="range" min={-180} max={180} value={t1d} onChange={(e) => setT1d(+e.target.value)} />
          </label>
          <label className="field">
            <span>
              Elbow θ2 = <span className="num">{t2d}°</span>
            </span>
            <input type="range" min={-170} max={170} value={t2d} onChange={(e) => setT2d(+e.target.value)} />
          </label>
          <div className="readout">
            Hand at x = <span className="num">{(pose.hand.x * 100).toFixed(1)} cm</span>, y ={' '}
            <span className="num">{(pose.hand.y * 100).toFixed(1)} cm</span>
          </div>
        </div>
      ) : (
        <div className="grid">
          <div className="readout">
            Target x = <span className="num">{(target.x * 100).toFixed(1)} cm</span>, y = <span className="num">{(target.y * 100).toFixed(1)} cm</span>
            <br />
            {ik ? (
              <>
                θ1 = <span className="num">{deg(ik.t1).toFixed(1)}°</span>, θ2 = <span className="num">{deg(ik.t2).toFixed(1)}°</span>
              </>
            ) : (
              <strong style={{ color: 'var(--danger)' }}>Out of reach — no angles work.</strong>
            )}
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <div className="segmented" role="group" aria-label="Elbow solution">
              <button aria-pressed={elbow === 'up'} onClick={() => setElbow('up')}>
                Elbow up
              </button>
              <button aria-pressed={elbow === 'down'} onClick={() => setElbow('down')}>
                Elbow down
              </button>
            </div>
            <label className="toggle" style={{ padding: 0 }}>
              <input type="checkbox" checked={showGhost} onChange={(e) => setShowGhost(e.target.checked)} /> Show the other solution
            </label>
          </div>
        </div>
      )}

      {lengthsEditable && (
        <div className="grid">
          <label className="field">
            <span>
              Upper arm L1 = <span className="num">{(L1 * 100).toFixed(0)} cm</span>
            </span>
            <input type="range" min={5} max={18} value={Math.round(L1 * 100)} onChange={(e) => setL1(+e.target.value / 100)} />
          </label>
          <label className="field">
            <span>
              Forearm L2 = <span className="num">{(L2 * 100).toFixed(0)} cm</span>
            </span>
            <input type="range" min={5} max={18} value={Math.round(L2 * 100)} onChange={(e) => setL2(+e.target.value / 100)} />
          </label>
        </div>
      )}
    </div>
  );
}
