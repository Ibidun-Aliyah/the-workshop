/**
 * Draws a two-link arm in 2D (SVG). Used by the lesson widgets and the
 * animated explainers. Works in metres; drawn in centimetres; y points UP.
 */
import { useRef, type PointerEvent, type ReactNode } from 'react';
import { forwardKinematics, reachLimits, type Point } from '@/lib/kinematics/twoLink';

export interface ArmSvgProps {
  L1: number;
  L2: number;
  t1: number; // rad
  t2: number; // rad
  /** Visible area in cm: [xmin, xmax, ymin, ymax]. */
  view?: [number, number, number, number];
  showReach?: boolean;
  showVectors?: boolean;
  showComponents?: boolean;
  showTriangle?: boolean;
  showAngles?: boolean;
  target?: Point | null;
  targetBad?: boolean;
  trail?: Point[];
  ghost?: { t1: number; t2: number } | null;
  /** Called with the pointer position (in metres) and which part is being dragged. */
  onDrag?: (p: Point, part: 'elbow' | 'hand') => void;
  /** Extra SVG drawn on top (in cm coordinates, y up). */
  children?: ReactNode;
  height?: number;
  label?: string;
}

const CM = 100;

export function ArmSvg({
  L1,
  L2,
  t1,
  t2,
  view = [-25, 25, -10, 25],
  showReach,
  showVectors,
  showComponents,
  showTriangle,
  showAngles = true,
  target,
  targetBad,
  trail,
  ghost,
  onDrag,
  children,
  height = 320,
  label = 'Two-link robot arm',
}: ArmSvgProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<'elbow' | 'hand' | null>(null);
  const [x0, x1, y0, y1] = view;
  const { elbow, hand } = forwardKinematics(L1, L2, t1, t2);
  const P = (p: Point) => ({ x: p.x * CM, y: p.y * CM });
  const e = P(elbow);
  const h = P(hand);
  const { min, max } = reachLimits(L1, L2);

  const toWorld = (ev: PointerEvent): Point | null => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    // inside the <g> we flip y, so un-flip here
    return { x: pt.x / CM, y: -pt.y / CM };
  };

  const onDown = (ev: PointerEvent) => {
    if (!onDrag) return;
    const w = toWorld(ev);
    if (!w) return;
    // Pick whichever joint is closer to the pointer.
    const dE = Math.hypot(w.x - elbow.x, w.y - elbow.y);
    const dH = Math.hypot(w.x - hand.x, w.y - hand.y);
    dragging.current = dH <= dE ? 'hand' : 'elbow';
    (ev.target as Element).setPointerCapture?.(ev.pointerId);
    onDrag(w, dragging.current);
  };
  const onMove = (ev: PointerEvent) => {
    if (!dragging.current || !onDrag) return;
    const w = toWorld(ev);
    if (w) onDrag(w, dragging.current);
  };
  const onUp = () => {
    dragging.current = null;
  };

  const arc = (r: number, a0: number, a1: number) => {
    // small angle arc from a0 to a1 (radians), radius r (cm)
    const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
    const sweep = a1 > a0 ? 1 : 0;
    const p0 = { x: r * Math.cos(a0), y: r * Math.sin(a0) };
    const p1 = { x: r * Math.cos(a1), y: r * Math.sin(a1) };
    return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} ${sweep} ${p1.x} ${p1.y}`;
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`${x0} ${-y1} ${x1 - x0} ${y1 - y0}`}
      style={{ width: '100%', height, touchAction: 'none', cursor: onDrag ? 'grab' : 'default', display: 'block' }}
      role="img"
      aria-label={label}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      className="arm-svg"
    >
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent-2)" />
        </marker>
      </defs>
      {/* flip y so maths "up" is screen "up" */}
      <g transform="scale(1,-1)">
        {/* grid every 5 cm */}
        {Array.from({ length: Math.floor((x1 - x0) / 5) + 1 }, (_, i) => Math.ceil(x0 / 5) * 5 + i * 5).map((x) => (
          <line key={`gx${x}`} x1={x} y1={y0} x2={x} y2={y1} className={x === 0 ? 'grid-axis' : 'grid-line'} />
        ))}
        {Array.from({ length: Math.floor((y1 - y0) / 5) + 1 }, (_, i) => Math.ceil(y0 / 5) * 5 + i * 5).map((y) => (
          <line key={`gy${y}`} x1={x0} y1={y} x2={x1} y2={y} className={y === 0 ? 'grid-axis' : 'grid-line'} />
        ))}

        {showReach && (
          <path
            d={`M ${max * CM} 0 A ${max * CM} ${max * CM} 0 1 0 ${-max * CM} 0 A ${max * CM} ${max * CM} 0 1 0 ${max * CM} 0 Z
                M ${min * CM} 0 A ${min * CM} ${min * CM} 0 1 1 ${-min * CM} 0 A ${min * CM} ${min * CM} 0 1 1 ${min * CM} 0 Z`}
            className="reach"
            fillRule="evenodd"
          />
        )}

        {trail && trail.length > 1 && (
          <polyline points={trail.map((p) => `${p.x * CM},${p.y * CM}`).join(' ')} className="trail" />
        )}

        {ghost && (() => {
          const g = forwardKinematics(L1, L2, ghost.t1, ghost.t2);
          return (
            <polyline points={`0,0 ${g.elbow.x * CM},${g.elbow.y * CM} ${g.hand.x * CM},${g.hand.y * CM}`} className="ghost" />
          );
        })()}

        {showTriangle && (
          <>
            <polygon points={`0,0 ${e.x},${e.y} ${h.x},${h.y}`} className="triangle" />
            <line x1={0} y1={0} x2={h.x} y2={h.y} className="r-line" />
          </>
        )}

        {showComponents && (
          <>
            <line x1={0} y1={0} x2={e.x} y2={0} className="comp comp-x" />
            <line x1={e.x} y1={0} x2={e.x} y2={e.y} className="comp comp-y" />
            <line x1={e.x} y1={e.y} x2={h.x} y2={e.y} className="comp comp-x" />
            <line x1={h.x} y1={e.y} x2={h.x} y2={h.y} className="comp comp-y" />
          </>
        )}

        {/* links */}
        <line x1={0} y1={0} x2={e.x} y2={e.y} className="link link-1" />
        <line x1={e.x} y1={e.y} x2={h.x} y2={h.y} className="link link-2" />

        {showVectors && (
          <>
            <line x1={0} y1={0} x2={e.x} y2={e.y} className="vec" markerEnd="url(#arrow)" />
            <line x1={e.x} y1={e.y} x2={h.x} y2={h.y} className="vec" markerEnd="url(#arrow)" />
          </>
        )}

        {showAngles && (
          <>
            <path d={arc(3.2, 0, t1)} className="angle-arc a1" />
            <g transform={`translate(${e.x} ${e.y})`}>
              <line x1={0} y1={0} x2={4.5 * Math.cos(t1)} y2={4.5 * Math.sin(t1)} className="extension" />
              <path d={arc(2.6, t1, t1 + t2)} className="angle-arc a2" />
            </g>
          </>
        )}

        {/* joints */}
        <rect x={-2.2} y={-2.2} width={4.4} height={4.4} rx={1} className="base" />
        <circle cx={e.x} cy={e.y} r={1.3} className="joint" />
        <circle cx={h.x} cy={h.y} r={1.1} className="hand" />

        {target && (
          <g transform={`translate(${target.x * CM} ${target.y * CM})`} className={targetBad ? 'target bad' : 'target'}>
            <circle r={1.6} />
            <line x1={-2.4} y1={0} x2={2.4} y2={0} />
            <line x1={0} y1={-2.4} x2={0} y2={2.4} />
          </g>
        )}
        {children}
      </g>
      {/* text must not be flipped, so it lives outside the flipped group */}
      {showAngles && (
        <>
          <text x={4.2 * Math.cos(t1 / 2)} y={-4.2 * Math.sin(t1 / 2)} className="svg-label a1">
            θ1
          </text>
          <text
            x={e.x + 3.6 * Math.cos(t1 + t2 / 2)}
            y={-(e.y + 3.6 * Math.sin(t1 + t2 / 2))}
            className="svg-label a2"
          >
            θ2
          </text>
        </>
      )}
    </svg>
  );
}
