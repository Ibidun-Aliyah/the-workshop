/** HALL OF ENGINEERS — short, sourced cards about real women in STEM, unlocked by levelling up. */
import { engineers } from '@/content';
import { LEVELS } from '@/gamification/xp';
import { useGamification } from '@/gamification/useGamification';

export function Hall() {
  const { level } = useGamification();
  return (
    <div className="stack">
      <h1>Hall of Engineers</h1>
      <p className="muted">Real people who did remarkable engineering and science. A new card unlocks as you level up.</p>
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
  );
}
