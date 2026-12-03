/** HALL OF ENGINEERS — short, sourced cards about real women in STEM, unlocked by levelling up. */
import { badges, engineers } from '@/content';
import { LEVELS } from '@/gamification/xp';
import { useGamification } from '@/gamification/useGamification';

export function Hall() {
  const { level, earned, streak } = useGamification();
  return (
    <>
      <header className="page-head">
        <span className="eyebrow">{level.name}</span>
        <h1>Badges & Hall of Engineers</h1>
        <p className="lede">Badges are for understanding, not clicking. Streaks are gentle: up to 2 missed days in a row don't break them (current: {streak} days).</p>
      </header>
      <div className="section-head">
        <h2>Badges</h2>
        <span className="spacer" />
        <span className="muted small num">
          {earned.length} of {badges.length}
        </span>
      </div>
      <ul className="badge-list">
        {badges.map((b) => {
          const has = earned.includes(b.id);
          return (
            <li key={b.id} className={has ? 'earned' : ''}>
              <span className="badge-mark" aria-hidden>
                {has ? '★' : '☆'}
              </span>
              <span>
                <strong>{b.name}</strong>
                <span className="small muted"> — {b.description}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="section">
      <div className="section-head">
        <h2>Hall of Engineers</h2>
        <span className="spacer" />
        <span className="muted small">A new card unlocks as you level up</span>
      </div>
      <div className="hall-grid">
        {engineers.map((e) => {
          const open = e.unlockLevel <= level.index;
          return (
            <article key={e.id} className={`hall-card ${open ? '' : 'locked'}`}>
              {open ? (
                <>
                  <h2>{e.name}</h2>
                  <p className="muted small" style={{ marginTop: -6 }}>
                    {[e.years, e.field].filter(Boolean).join(' · ')}
                  </p>
                  <ul>
                    {e.facts.map((f, i) => (
                      <li key={i}>{f}</li>
                    ))}
                  </ul>
                  <p className="small muted" style={{ margin: 0 }}>
                    Sources: {e.sources.join('; ')}
                  </p>
                </>
              ) : (
                <>
                  <h2>Locked</h2>
                  <p className="muted small">Reach {LEVELS[e.unlockLevel].name} to unlock.</p>
                </>
              )}
            </article>
          );
        })}
      </div>
      </div>
    </>
  );
}
