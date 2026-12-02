/**
 * Volta — the Workshop's original robot sidekick.
 * Soldering-iron antenna, and a battery-gauge belly that fills as she levels up.
 * Pure SVG: tiny, crisp at any size, follows the theme colours.
 */
interface Props {
  /** 0–1: how full the battery belly is. */
  charge?: number;
  size?: number;
  mood?: 'happy' | 'thinking' | 'cheer';
}

export function Volta({ charge = 0.3, size = 96, mood = 'happy' }: Props) {
  const c = Math.max(0, Math.min(1, charge));
  const fillH = 26 * c;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="Volta the robot sidekick">
      {/* soldering-iron antenna */}
      <line x1="50" y1="20" x2="50" y2="6" stroke="var(--text-muted)" strokeWidth="3" strokeLinecap="round" />
      <rect x="46" y="12" width="8" height="5" rx="2" fill="var(--accent-2)" />
      <circle cx="50" cy="5" r="3" fill="var(--warning)" />
      {/* head */}
      <rect x="24" y="20" width="52" height="30" rx="12" fill="var(--surface-2)" stroke="var(--accent)" strokeWidth="3" />
      {mood === 'thinking' ? (
        <>
          <line x1="37" y1="35" x2="45" y2="35" stroke="var(--text)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="62" cy="34" r="4" fill="var(--text)" />
        </>
      ) : (
        <>
          <circle cx="40" cy="34" r="4" fill="var(--text)" />
          <circle cx="60" cy="34" r="4" fill="var(--text)" />
        </>
      )}
      <path
        d={mood === 'cheer' ? 'M40 41 Q50 50 60 41' : 'M42 42 Q50 47 58 42'}
        stroke="var(--text)"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      {/* body with battery-gauge belly */}
      <rect x="30" y="54" width="40" height="34" rx="8" fill="var(--surface-2)" stroke="var(--accent)" strokeWidth="3" />
      <rect x="40" y="58" width="20" height="28" rx="3" fill="none" stroke="var(--text-muted)" strokeWidth="2" />
      <rect x="46" y="55.5" width="8" height="3" rx="1" fill="var(--text-muted)" />
      <rect x="41" y={85 - fillH} width="18" height={fillH} rx="2" fill="var(--success)" />
      {/* arms */}
      <path d={mood === 'cheer' ? 'M30 62 L18 48' : 'M30 64 L20 74'} stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
      <path d={mood === 'cheer' ? 'M70 62 L82 48' : 'M70 64 L80 74'} stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" />
      {/* wheels */}
      <circle cx="40" cy="92" r="5" fill="var(--text-muted)" />
      <circle cx="60" cy="92" r="5" fill="var(--text-muted)" />
    </svg>
  );
}

/** Volta with a speech bubble. Only shown when the Sidekick toggle is on. */
export function SidekickSays({ children, mood }: { children: React.ReactNode; mood?: Props['mood'] }) {
  return (
    <div className="sidekick">
      <Volta mood={mood} size={72} />
      <div className="speech">{children}</div>
    </div>
  );
}
