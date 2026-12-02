import { useState } from 'react';
import { getApiKey, maskKey, setApiKey } from '@/ai/keys';
import { useSettings, useStore } from '@/state/store';
import type { AiProvider } from '@/state/types';

/**
 * AI tutor settings. The tutor itself arrives in Phase 4; this stores the
 * choice and keys now. The app is fully usable with the tutor Off.
 */
export function AiPanel() {
  const { aiProvider } = useSettings();
  const update = useStore((s) => s.updateSettings);
  return (
    <div className="stack">
      <div className="segmented" role="group" aria-label="AI tutor provider">
        {(
          [
            ['off', 'Off'],
            ['claude', 'Claude (Anthropic)'],
            ['gemini', 'Gemini (Google)'],
          ] as [AiProvider, string][]
        ).map(([id, label]) => (
          <button key={id} aria-pressed={aiProvider === id} onClick={() => update({ aiProvider: id })}>
            {label}
          </button>
        ))}
      </div>
      {aiProvider !== 'off' && <KeyField provider={aiProvider} />}
      <p className="muted small">
        Keys stay only in this browser on this laptop: never in backups, never in the code, never sent anywhere except{' '}
        {aiProvider === 'gemini' ? 'Google' : 'Anthropic'}. Each tutor message costs a small amount of API credit (Gemini has a free tier
        with daily limits). A usage counter and the tutor itself arrive in Phase 4.
      </p>
    </div>
  );
}

function KeyField({ provider }: { provider: 'claude' | 'gemini' }) {
  const [saved, setSaved] = useState(() => getApiKey(provider));
  const [draft, setDraft] = useState('');
  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        setApiKey(provider, draft);
        setSaved(draft.trim());
        setDraft('');
      }}
    >
      <label className="field" style={{ flex: 1 }}>
        {provider === 'claude' ? 'Anthropic API key' : 'Gemini API key'}
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder={saved ? `Saved: ${maskKey(saved)}` : 'Paste your key here'}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      <button type="submit" className="primary" disabled={!draft.trim()} style={{ alignSelf: 'flex-end' }}>
        Save key
      </button>
      {saved && (
        <button
          type="button"
          className="danger"
          style={{ alignSelf: 'flex-end' }}
          onClick={() => {
            setApiKey(provider, '');
            setSaved('');
          }}
        >
          Remove key
        </button>
      )}
    </form>
  );
}
