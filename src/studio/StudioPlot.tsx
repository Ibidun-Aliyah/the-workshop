/**
 * A light 2D plot in SVG: grid, axes with numbers, several curves, and markers.
 * (We draw it ourselves: it's tiny and needs no library. uPlot is kept for the
 * fast time-series plots in the Test Arena later.)
 */
export interface Curve {
  pts: [number, number][];
  color: string;
  dashed?: boolean;
  label: string;
}

export interface View {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

/** Nice tick spacing: 1, 2 or 5 × a power of ten. */
export function niceStep(range: number, target = 8): number {
  const raw = range / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

const W = 640;
const H = 400;

export function StudioPlot({ curves, view, markers = [] }: { curves: Curve[]; view: View; markers?: { x: number; y: number; label: string }[] }) {
  const { x0, x1, y0, y1 } = view;
  const sx = (x: number) => ((x - x0) / (x1 - x0)) * W;
  const sy = (y: number) => H - ((y - y0) / (y1 - y0)) * H;
  const xs = niceStep(x1 - x0);
  const ys = niceStep(y1 - y0, 6);
  const ticks = (a: number, b: number, s: number) => {
    const out: number[] = [];
    for (let v = Math.ceil(a / s) * s; v <= b + 1e-9; v += s) out.push(Number(v.toPrecision(10)));
    return out;
  };
  const path = (pts: [number, number][]) => {
    let d = '';
    let pen = false;
    const span = y1 - y0;
    for (const [x, y] of pts) {
      if (!Number.isFinite(y) || y > y1 + 4 * span || y < y0 - 4 * span) {
        pen = false;
        continue;
      }
      d += `${pen ? 'L' : 'M'}${sx(x).toFixed(1)},${sy(y).toFixed(1)}`;
      pen = true;
    }
    return d;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="studio-plot" role="img" aria-label="Graph">
      <defs>
        <clipPath id="plot-clip">
          <rect width={W} height={H} />
        </clipPath>
      </defs>
      {ticks(x0, x1, xs).map((v) => (
        <g key={`x${v}`}>
          <line x1={sx(v)} y1={0} x2={sx(v)} y2={H} className={v === 0 ? 'pl-axis' : 'pl-grid'} />
          <text x={sx(v) + 3} y={Math.min(H - 4, Math.max(12, sy(0) + 13))} className="pl-tick">
            {v}
          </text>
        </g>
      ))}
      {ticks(y0, y1, ys).map((v) => (
        <g key={`y${v}`}>
          <line x1={0} y1={sy(v)} x2={W} y2={sy(v)} className={v === 0 ? 'pl-axis' : 'pl-grid'} />
          {v !== 0 && (
            <text x={Math.min(W - 30, Math.max(3, sx(0) + 4))} y={sy(v) - 3} className="pl-tick">
              {v}
            </text>
          )}
        </g>
      ))}
      <g clipPath="url(#plot-clip)">
        {curves.map((c, i) => (
          <path key={i} d={path(c.pts)} fill="none" stroke={c.color} strokeWidth={c.dashed ? 1.5 : 2.5} strokeDasharray={c.dashed ? '6 4' : undefined} />
        ))}
        {markers.map((m, i) => (
          <g key={i}>
            <circle cx={sx(m.x)} cy={sy(m.y)} r={5} className="pl-marker" />
            <text x={sx(m.x) + 8} y={sy(m.y) - 8} className="pl-label">
              {m.label}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
