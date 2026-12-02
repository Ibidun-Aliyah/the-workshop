/**
 * Drawing for Ohm's law: a battery (V), a resistor (R) and an ammeter (I),
 * plus "current dots" whose speed shows how big the current is.
 * `phase` (0–1) moves the dots; the widget/explainer advances it.
 */
export interface CircuitSvgProps {
  V: number;
  R: number;
  I: number;
  P: number;
  phase?: number;
  height?: number;
  hot?: boolean;
}

export function CircuitSvg({ V, R, I, P, phase = 0, height = 260, hot }: CircuitSvgProps) {
  // Loop path: rectangle 20..180 x 20..120
  const path: [number, number][] = [
    [20, 120],
    [20, 20],
    [180, 20],
    [180, 120],
    [20, 120],
  ];
  const seg = [100, 160, 100, 160];
  const total = seg.reduce((a, b) => a + b, 0);
  const pointAt = (d: number) => {
    let s = ((d % total) + total) % total;
    for (let i = 0; i < 4; i++) {
      if (s <= seg[i]) {
        const [x0, y0] = path[i];
        const [x1, y1] = path[i + 1];
        const f = s / seg[i];
        return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f];
      }
      s -= seg[i];
    }
    return path[0];
  };
  const dots = Array.from({ length: 12 }, (_, i) => pointAt((i / 12) * total + phase * total));
  const glow = Math.min(1, P / 20);
  return (
    <svg viewBox="0 0 200 140" style={{ width: '100%', height, display: 'block' }} className="arm-svg circuit" role="img" aria-label={`Circuit: ${V} volts across ${R} ohms`}>
      <polyline points={path.map((p) => p.join(',')).join(' ')} className="wire" />
      {/* battery on the left side */}
      <rect x={8} y={55} width={24} height={30} fill="var(--surface)" />
      <line x1={10} y1={62} x2={30} y2={62} className="cell-long" />
      <line x1={14} y1={70} x2={26} y2={70} className="cell-short" />
      <line x1={10} y1={78} x2={30} y2={78} className="cell-long" />
      <text x={36} y={74} className="svg-label" style={{ fontSize: 8 }}>
        {V.toFixed(1)} V
      </text>
      {/* resistor zig-zag on the top */}
      <rect x={75} y={12} width={50} height={16} fill="var(--surface)" />
      <polyline points="75,20 80,13 87,27 94,13 101,27 108,13 115,27 120,20 125,20" className={`resistor ${hot ? 'hot' : ''}`} style={{ opacity: 0.6 + 0.4 * glow }} />
      <text x={100} y={40} textAnchor="middle" className="svg-label" style={{ fontSize: 8 }}>
        {R.toFixed(R < 10 ? 2 : 0)} Ω
      </text>
      {/* ammeter on the right */}
      <circle cx={180} cy={70} r={12} fill="var(--surface)" className="meter" />
      <text x={180} y={73} textAnchor="middle" className="svg-label" style={{ fontSize: 8 }}>
        A
      </text>
      <text x={150} y={73} textAnchor="end" className="svg-label" style={{ fontSize: 8 }}>
        {I < 1 ? `${(I * 1000).toFixed(0)} mA` : `${I.toFixed(2)} A`}
      </text>
      {dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.8} className="charge" />
      ))}
      <text x={100} y={136} textAnchor="middle" className="svg-label" style={{ fontSize: 7 }}>
        Power turned into heat in the resistor: {P < 1 ? `${(P * 1000).toFixed(0)} mW` : `${P.toFixed(2)} W`}
      </text>
    </svg>
  );
}
