/**
 * SKILL MAP — every concept as a box, arrows from prerequisites.
 * 2D SVG (not 3D) so it is light on memory. Click a concept with a lesson to open it.
 */
import { concepts, tracks } from '@/content';
import { useLearner } from '@/state/store';
import { navigate } from '@/router';
import { layoutSkillMap, type NodeStatus } from './layout';

const W = 150;
const H = 46;
const GAP_X = 34;
const GAP_Y = 30;
const TOP = 34;

const STATUS_LABEL: Record<NodeStatus, string> = {
  done: '✓ Mastered',
  'in-progress': '◐ In progress',
  available: '● Ready',
  locked: '🔒 Do prerequisites first',
  soon: 'Lesson coming soon',
};

export function SkillMap() {
  const lessons = useLearner().progress.lessons;
  const { nodes, cols } = layoutSkillMap(concepts, lessons);
  const pos = new Map(nodes.map((n) => [n.concept.id, { x: n.col * (W + GAP_X), y: TOP + n.row * (H + GAP_Y) }]));
  const width = cols.length * (W + GAP_X) - GAP_X;
  const height = TOP + (Math.max(...nodes.map((n) => n.row)) + 1) * (H + GAP_Y);

  return (
    <div className="skillmap">
      <div className="skillmap-scroll">
        <svg viewBox={`-4 0 ${width + 8} ${height}`} width={width + 8} height={height} role="img" aria-label="Skill Map">
          {cols.map((t, i) => {
            const tr = tracks.find((x) => x.id === t)!;
            return (
              <text key={t} x={i * (W + GAP_X) + W / 2} y={18} textAnchor="middle" className="sm-col">
                <tspan fill={tr.color}>■</tspan> {tr.short}
              </text>
            );
          })}
          {/* arrows from prerequisites */}
          {nodes.flatMap((n) =>
            n.concept.prerequisites.map((p) => {
              const a = pos.get(p);
              const b = pos.get(n.concept.id)!;
              if (!a) return null;
              const x1 = a.x + W / 2;
              const y1 = a.y + H;
              const x2 = b.x + W / 2;
              const y2 = b.y;
              const my = (y1 + y2) / 2;
              return <path key={`${p}-${n.concept.id}`} d={`M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2 - 4}`} className="sm-edge" markerEnd="url(#sm-arrow)" />;
            }),
          )}
          <defs>
            <marker id="sm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" className="sm-arrowhead" />
            </marker>
          </defs>
          {nodes.map((n) => {
            const p = pos.get(n.concept.id)!;
            const clickable = Boolean(n.concept.lessonId);
            const open = () => clickable && navigate(`/lesson/${n.concept.lessonId}`);
            return (
              <g
                key={n.concept.id}
                transform={`translate(${p.x} ${p.y})`}
                className={`sm-node ${n.status}`}
                role={clickable ? 'link' : undefined}
                tabIndex={clickable ? 0 : undefined}
                aria-label={`${n.concept.title}: ${STATUS_LABEL[n.status]}`}
                onClick={open}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())}
                style={{ cursor: clickable ? 'pointer' : 'default' }}
              >
                <title>{`${n.concept.title} — ${STATUS_LABEL[n.status]}`}</title>
                <rect width={W} height={H} rx={8} />
                <foreignObject x={6} y={4} width={W - 12} height={H - 8}>
                  <div className="sm-label">
                    <span>{n.concept.title}</span>
                    <small>{STATUS_LABEL[n.status]}</small>
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="row small muted sm-legend">
        {(['available', 'in-progress', 'done', 'locked', 'soon'] as NodeStatus[]).map((s) => (
          <span key={s} className={`sm-key ${s}`}>
            <i /> {STATUS_LABEL[s]}
          </span>
        ))}
      </div>
    </div>
  );
}
