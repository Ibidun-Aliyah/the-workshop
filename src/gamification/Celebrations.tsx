/**
 * Watches for newly earned badges and level-ups and celebrates each ONCE:
 * a small notice, and (if Celebrations are on) resistor confetti and a chime.
 */
import { useEffect, useState } from 'react';
import { badges } from '@/content';
import { useLearner, useStore } from '@/state/store';
import { useGamification } from './useGamification';
import { playChime } from './celebrate';

interface Notice {
  title: string;
  body: string;
}

export function Celebrations() {
  const learner = useLearner();
  const { gamification, celebrations } = learner.settings;
  const markCelebrated = useStore((s) => s.markCelebrated);
  const { earned, level } = useGamification();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confetti, setConfetti] = useState(0);

  // Notices fade away by themselves after 8 s (and can be closed earlier).
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 8000);
    return () => clearTimeout(t);
  }, [notice]);

  const fresh = earned.filter((b) => !learner.progress.badges.includes(b));
  const levelUp = level.index > learner.progress.levelSeen;
  const key = `${fresh.join(',')}|${level.index}`;

  useEffect(() => {
    if (!fresh.length && !levelUp) return;
    if (gamification) {
      const parts: string[] = [];
      if (levelUp) parts.push(`You're now a ${level.name}.`);
      for (const id of fresh) {
        const b = badges.find((x) => x.id === id);
        if (b) parts.push(`${b.name}: ${b.description}`);
      }
      setNotice({ title: levelUp ? 'Level up' : fresh.length > 1 ? 'Badges earned' : 'Badge earned', body: parts.join(' ') });
      if (celebrations && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        setConfetti((n) => n + 1);
        playChime();
      }
    }
    markCelebrated(fresh, level.index);
    // key captures exactly what changed
  }, [key]); // eslint-disable-line

  return (
    <>
      {confetti > 0 && <ResistorConfetti key={confetti} />}
      {notice && (
        <div className="toast" role="status">
          <div>
            <strong>{notice.title}</strong>
            <p style={{ margin: 0 }}>{notice.body}</p>
          </div>
          <button onClick={() => setNotice(null)} aria-label="Close">
            ✕
          </button>
        </div>
      )}
    </>
  );
}

/** Falling resistors, with real colour bands. Removed after the animation. */
function ResistorConfetti() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), 2600);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  const bands = ['#8b4513', '#000', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#9e9e9e', '#d4af37'];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => {
        const b = [bands[i % 10], bands[(i * 3) % 10], bands[(i * 7) % 10]];
        return (
          <svg
            key={i}
            width="34"
            height="12"
            viewBox="0 0 34 12"
            style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.12}s`, transform: `rotate(${(i * 47) % 360}deg)` }}
          >
            <line x1="0" y1="6" x2="34" y2="6" stroke="#999" strokeWidth="1.5" />
            <rect x="8" y="2" width="18" height="8" rx="3" fill="#e8d3a9" />
            <rect x="11" y="2" width="2" height="8" fill={b[0]} />
            <rect x="15" y="2" width="2" height="8" fill={b[1]} />
            <rect x="19" y="2" width="2" height="8" fill={b[2]} />
            <rect x="23" y="2" width="1.5" height="8" fill="#d4af37" />
          </svg>
        );
      })}
    </div>
  );
}
