import { THEMES } from '@/themes/themes';
import { useSettings, useStore } from '@/state/store';
import type { Settings } from '@/state/types';

/** Theme cards + light/dark/system switch. Changes apply instantly. */
export function ThemePicker() {
  const settings = useSettings();
  const update = useStore((s) => s.updateSettings);
  return (
    <div className="stack">
      <div className="grid" role="group" aria-label="Theme">
        {THEMES.map((t) => (
          <button
            key={t.id}
            className="theme-option"
            aria-pressed={settings.theme === t.id}
            onClick={() => update({ theme: t.id })}
          >
            <div className="swatch" aria-hidden>
              {t.swatch.map((c, i) => (
                <span key={i} style={{ background: c }} />
              ))}
            </div>
            <strong>{t.name}</strong>
            <span className="muted small">{t.description}</span>
          </button>
        ))}
      </div>
      <div className="row">
        <span>Mode:</span>
        <div className="segmented" role="group" aria-label="Light or dark mode">
          {(['light', 'dark', 'system'] as Settings['colorMode'][]).map((m) => (
            <button key={m} aria-pressed={settings.colorMode === m} onClick={() => update({ colorMode: m })}>
              {m === 'system' ? 'Match Windows' : m[0].toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The three independent fun toggles. Any theme can use any combination. */
export function FunToggles() {
  const s = useSettings();
  const update = useStore((st) => st.updateSettings);
  const items: { key: 'gamification' | 'sidekick' | 'celebrations'; label: string; help: string }[] = [
    { key: 'gamification', label: 'Gamification', help: 'XP, levels, badges and quests — earned by understanding, not clicking.' },
    { key: 'sidekick', label: 'Sidekick', help: 'Volta the robot gives hints and reacts to your results.' },
    { key: 'celebrations', label: 'Celebrations & sound', help: 'Resistor confetti and little sounds when you get things right.' },
  ];
  return (
    <div>
      {items.map((it) => (
        <label key={it.key} className="toggle">
          <input type="checkbox" checked={s[it.key]} onChange={(e) => update({ [it.key]: e.target.checked })} />
          <span>
            <strong>{it.label}</strong>
            <br />
            <span className="muted small">{it.help}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
