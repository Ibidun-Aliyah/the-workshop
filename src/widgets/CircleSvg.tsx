/**
 * Drawing for trigonometry & rotation: a circle of radius R, a point at angle θ,
 * its x (cos) and y (sin) parts, and optionally the point rotated by α.
 * Units: drawing in cm, y up.
 */
import { useRef, type ReactNode } from 'react';
import { svgPoint } from './Slider';

export interface CircleSvgProps {
  R: number; // m
  theta: number; // rad
  alpha?: number; // rad, rotation
  showTriangle?: boolean;
  showRotated?: boolean;
  onDragAngle?: (theta: number) => void;
  height?: number;
  children?: ReactNode;
}

export function CircleSvg({ R, theta, alpha = 0, showTriangle = true, showRotated = false, onDragAngle, height = 300 }: CircleSvgProps) {
  const ref = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const r = R * 100;
  const x = r * Math.cos(theta);
  const y = r * Math.sin(theta);
  const xr = r * Math.cos(theta + alpha);
  const yr = r * Math.sin(theta + alpha);
  const ext = Math.max(12, r * 1.3);
  const move = (cx: number, cy: number) => {
    const p = ref.current && svgPoint(ref.current, cx, cy);
    if (p && onDragAngle) onDragAngle(Math.atan2(-p.y, p.x));
  };
  const arc = (rad: number, a0: number, a1: number) => {
    const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
    const sweep = a1 > a0 ? 1 : 0;
    return `M ${rad * Math.cos(a0)} ${rad * Math.sin(a0)} A ${rad} ${rad} 0 ${large} ${sweep} ${rad * Math.cos(a1)} ${rad * Math.sin(a1)}`;
  };
  return (
    <svg
      ref={ref}
      viewBox={`${-ext} ${-ext} ${2 * ext} ${2 * ext}`}
      style={{ width: '100%', height, touchAction: 'none', cursor: onDragAngle ? 'grab' : 'default', display: 'block' }}
      className="arm-svg"
      role="img"
      aria-label="Circle showing an angle and its cos and sin parts"
      onPointerDown={(e) => {
        if (!onDragAngle) return;
        drag.current = true;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        move(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => drag.current && move(e.clientX, e.clientY)}
      onPointerUp={() => (drag.current = false)}
    >
      <g transform="scale(1,-1)">
        <line x1={-ext} y1={0} x2={ext} y2={0} className="grid-axis" />
        <line x1={0} y1={-ext} x2={0} y2={ext} className="grid-axis" />
        <circle r={r} className="circle-path" />
        {showTriangle && (
          <>
            <line x1={0} y1={0} x2={x} y2={0} className="comp comp-x" style={{ strokeWidth: ext / 60 }} />
            <line x1={x} y1={0} x2={x} y2={y} className="comp comp-y" style={{ strokeWidth: ext / 60 }} />
          </>
        )}
        <path d={arc(ext * 0.18, 0, theta)} className="angle-arc a1" style={{ strokeWidth: ext / 80 }} />
        <line x1={0} y1={0} x2={x} y2={y} className="link link-1" style={{ strokeWidth: ext / 30 }} />
        <circle cx={x} cy={y} r={ext / 28} className="hand" />
        {showRotated && (
          <>
            <path d={arc(ext * 0.28, theta, theta + alpha)} className="angle-arc a2" style={{ strokeWidth: ext / 80 }} />
            <line x1={0} y1={0} x2={xr} y2={yr} className="link link-2" style={{ strokeWidth: ext / 30 }} />
            <circle cx={xr} cy={yr} r={ext / 28} className="joint" />
          </>
        )}
      </g>
      <text x={ext * 0.22 * Math.cos(theta / 2)} y={-ext * 0.22 * Math.sin(theta / 2)} className="svg-label a1" style={{ fontSize: ext / 12 }}>
        θ
      </text>
      {showRotated && (
        <text
          x={ext * 0.33 * Math.cos(theta + alpha / 2)}
          y={-ext * 0.33 * Math.sin(theta + alpha / 2)}
          className="svg-label a2"
          style={{ fontSize: ext / 12 }}
        >
          α
        </text>
      )}
      {showTriangle && (
        <>
          <text x={x / 2} y={ext / 9} className="svg-label" style={{ fontSize: ext / 14, fill: 'var(--success)' }} textAnchor="middle">
            x = R cos θ
          </text>
          <text x={x + ext / 40} y={-y / 2} className="svg-label" style={{ fontSize: ext / 14, fill: 'var(--danger)' }}>
            y = R sin θ
          </text>
        </>
      )}
    </svg>
  );
}
