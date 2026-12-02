/** Drawing for batteries: a battery whose level drops as hours pass, with a load (bulb/fan) drawing power. */
export interface BatterySvgProps {
  /** 0–1 charge left. */
  level: number;
  /** Text shown on the battery, e.g. "12 V 100 Ah". */
  rating: string;
  /** Load in W. */
  load: number;
  /** Hours elapsed / runtime text. */
  status: string;
  height?: number;
  /** Fraction you're allowed to use (depth of discharge) — shows a "don't go below" line. */
  dod?: number;
}

export function BatterySvg({ level, rating, load, status, height = 230, dod = 1 }: BatterySvgProps) {
  const l = Math.max(0, Math.min(1, level));
  const innerH = 100;
  const fillH = innerH * l;
  const reserveY = 20 + innerH - innerH * (1 - dod);
  const color = l > 1 - dod + 0.15 ? 'var(--success)' : l > 1 - dod ? 'var(--warning)' : 'var(--danger)';
  return (
    <svg viewBox="0 0 220 140" style={{ width: '100%', height, display: 'block' }} className="arm-svg" role="img" aria-label={`Battery ${Math.round(l * 100)}% full`}>
      <rect x={30} y={20} width={60} height={innerH} rx={6} className="batt-case" />
      <rect x={50} y={12} width={20} height={8} rx={2} className="batt-case" />
      <rect x={34} y={20 + innerH - fillH + 4} width={52} height={Math.max(0, fillH - 8)} rx={3} fill={color} />
      {dod < 1 && (
        <>
          <line x1={26} y1={reserveY} x2={94} y2={reserveY} className="dim-line" style={{ strokeDasharray: '3 2' }} />
          <text x={96} y={reserveY + 3} className="svg-label" style={{ fontSize: 6 }}>
            stop here (DoD {Math.round(dod * 100)}%)
          </text>
        </>
      )}
      <text x={60} y={136} textAnchor="middle" className="svg-label" style={{ fontSize: 7.5 }}>
        {rating}
      </text>
      <text x={60} y={74} textAnchor="middle" className="svg-label" style={{ fontSize: 11, fontWeight: 700 }}>
        {Math.round(l * 100)}%
      </text>
      {/* wire to load */}
      <polyline points="90,40 150,40 150,55" className="wire" />
      <polyline points="90,100 150,100 150,85" className="wire" />
      <circle cx={150} cy={70} r={15} className="load" style={{ opacity: l > 1 - dod ? 0.5 + Math.min(0.5, load / 400) : 0.15 }} />
      <text x={150} y={73} textAnchor="middle" className="svg-label" style={{ fontSize: 7 }}>
        {load} W
      </text>
      <text x={150} y={124} textAnchor="middle" className="svg-label" style={{ fontSize: 7 }}>
        {status}
      </text>
    </svg>
  );
}
