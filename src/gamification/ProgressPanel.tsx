/** Level, XP, streak and badges. Only shown when Gamification is on. */
import { badges } from '@/content';
import { Volta } from '@/components/Volta';
import { useSettings } from '@/state/store';
import { useGamification } from './useGamification';

export function ProgressPanel() {
  const { sidekick } = useSettings();
  const { xp, level, earned, streak } = useGamification();
  return (
    <section className="progress-panel">
      <div className="pp-level">
        {sidekick && <Volta charge={level.progress} size={64} />}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="pp-row">
            <span className="pp-name">{level.name}</span>
            <span className="num muted small">{xp} XP</span>
          </div>
          <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level.progress * 100)}>
            <span style={{ width: `${level.progress * 100}%` }} />
          </div>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            {level.nextName ? `${level.toNext} XP to ${level.nextName}. XP comes from solving problems and remembering them in review.` : 'Top level reached.'}
          </p>
        </div>
        <div className="pp-streak">
          <span className="num pp-big">{streak}</span>
          <span className="muted small">day streak</span>
        </div>
      </div>
      <div className="pp-badges">
        {badges.map((b) => {
          const has = earned.includes(b.id);
          return (
            <span key={b.id} className={`badge ${has ? 'earned' : ''}`} title={`${b.name}: ${b.description}${has ? '' : ' (not yet)'}`}>
              {b.name}
            </span>
          );
        })}
      </div>
      <p className="muted small" style={{ margin: 0 }}>
        Streaks are gentle: missing up to 2 days in a row doesn't break them. <a href="#/hall">Hall of Engineers →</a>
      </p>
    </section>
  );
}
