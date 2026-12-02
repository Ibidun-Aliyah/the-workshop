/**
 * Drawing for torque: a bar hinged at a pivot, a force F pushing at distance r
 * and angle φ to the bar. The dashed part of the arrow is the useful
 * perpendicular part, F sin φ. Drawing in cm-ish units, y up.
 */
export interface LeverSvgProps {
  L: number; // bar length, m
  r: number; // where the force acts, m
  F: number; // N (arrow length scales with it)
  phi: number; // rad, angle between bar and force
  Fmax?: number;
  height?: number;
  label?: string;
}

export function LeverSvg({ L, r, F, phi, Fmax = 50, height = 240, label = 'Lever with a force' }: LeverSvgProps) {
  const len = L * 100;
  const rx = r * 100;
  const k = (len * 0.45) / Fmax; // arrow length scale
  const fx = -F * k * Math.cos(phi); // force points "into" the bar from the right-hand side... keep simple:
  const fy = -F * k * Math.sin(phi);
  const perp = -F * k * Math.sin(phi);
  const pad = len * 0.12;
  const vb = `${-pad} ${-len * 0.55} ${len + 2 * pad} ${len * 0.75}`;
  return (
    <svg viewBox={vb} style={{ width: '100%', height, display: 'block' }} className="arm-svg" role="img" aria-label={label}>
      <defs>
        <marker id="farrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--danger)" />
        </marker>
        <marker id="parrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--success)" />
        </marker>
      </defs>
      <g transform="scale(1,-1)">
        {/* wall + hinge */}
        <rect x={-pad * 0.8} y={-len * 0.15} width={pad * 0.5} height={len * 0.3} className="base" />
        <rect x={0} y={-len * 0.018} width={len} height={len * 0.036} rx={len * 0.01} className="lever-bar" />
        <circle r={len * 0.03} className="joint" />
        {/* distance r */}
        <line x1={0} y1={-len * 0.08} x2={rx} y2={-len * 0.08} className="dim-line" />
        <line x1={rx} y1={-len * 0.05} x2={rx} y2={-len * 0.11} className="dim-line" />
        {/* force: arrow ends at the point of action */}
        <line x1={rx - fx} y1={-fy} x2={rx} y2={0} className="force" markerEnd="url(#farrow)" />
        {/* perpendicular part */}
        <line x1={rx} y1={-perp} x2={rx} y2={0} className="force-perp" markerEnd="url(#parrow)" />
      </g>
      <text x={rx / 2} y={len * 0.14} className="svg-label" textAnchor="middle" style={{ fontSize: len * 0.05 }}>
        r = {(r * 100).toFixed(0)} cm
      </text>
      <text x={rx - fx + len * 0.01} y={fy - len * 0.02} className="svg-label" style={{ fontSize: len * 0.05, fill: 'var(--danger)' }}>
        F
      </text>
      <text x={rx + len * 0.015} y={perp / 2} className="svg-label" style={{ fontSize: len * 0.045, fill: 'var(--success)' }}>
        F⊥ = F sin φ
      </text>
    </svg>
  );
}
