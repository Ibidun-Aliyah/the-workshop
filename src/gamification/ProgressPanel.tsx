/** Level, XP and streak, compact for the Home side rail. Only shown when Gamification is on. */
import { badges } from '@/content';
import { Volta } from '@/components/Volta';
import { useSettings } from '@/state/store';
import { useGamification } from './useGamification';

export function ProgressPanel() {
  const { sidekick } = useSettings();
  const { xp, level, earned, streak } = useGamification();
  return (
    <div className="rail-block progress-panel">
      <div className="pp-level">
        {sidekick && <Volta charge={level.progress} size={52} />}
        <div style={{ flex: 1, minWidth: 0 }}>
          <span className="eyebrow">Level</span>
          <div className="pp-row">
            <span className="pp-name">{level.name}</span>
            <span className="num muted small">{xp} XP</span>
          </div>
          <div className="meter" role="progressbar" aria-label="Progress to next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level.progress * 100)}>
            <span style={{ width: `${level.progress * 100}%` }} />
          </div>
        </div>
      </div>
      <p className="small muted" style={{ margin: '8px 0' }}>
        {level.nextName ? `${level.toNext} XP to ${level.nextName}. Earned by solving problems and remembering them.` : 'Top level reached.'}
      </p>
      <dl className="pp-stats">
        <div>
          <dt>Streak</dt>
          <dd className="num">{streak} d</dd>
        </div>
        <div>
          <dt>Badges</dt>
          <dd className="num">
            {earned.length}/{badges.length}
          </dd>
        </div>
      </dl>
      <a href="#/hall" className="small">
        Badges & Hall of Engineers
      </a>
    </div>
  );
}
