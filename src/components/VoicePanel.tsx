import { useEffect, useState } from 'react';
import { listVoices, onVoicesReady, speak, speechAvailable, stopSpeaking, type VoiceInfo } from '@/explainers/narration';
import { useSettings, useStore } from '@/state/store';

/** Narration on/off, voice choice, speed, test button, and explainer auto-advance. */
export function VoicePanel() {
  const s = useSettings();
  const update = useStore((st) => st.updateSettings);
  const [voices, setVoices] = useState<VoiceInfo[]>([]);
  useEffect(() => onVoicesReady(() => setVoices(listVoices())), []);

  return (
    <div className="stack">
      <label className="toggle">
        <input type="checkbox" checked={s.autoAdvance} onChange={(e) => update({ autoAdvance: e.target.checked })} />
        <span>
          <strong>Explainers move on by themselves</strong>
          <br />
          <span className="muted small">Off (recommended): each scene waits for you to press "Next scene".</span>
        </span>
      </label>
      <label className="toggle">
        <input type="checkbox" checked={s.narration} onChange={(e) => update({ narration: e.target.checked })} disabled={!speechAvailable()} />
        <span>
          <strong>Read captions aloud</strong>
          <br />
          <span className="muted small">
            Uses your browser's built-in voices. Captions always show, so this is optional. "Google" voices usually sound best but need
            internet; offline voices can sound robotic.
          </span>
        </span>
      </label>
      {s.narration && (
        <div className="grid">
          <label className="field">
            Voice
            <select value={s.voiceName ?? ''} onChange={(e) => update({ voiceName: e.target.value || null })}>
              <option value="">Automatic (best available)</option>
              {voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.lang}){v.offline ? '' : ' · needs internet'}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>
              Speed: <span className="num">{s.speechRate.toFixed(2)}×</span>
            </span>
            <input type="range" min={0.6} max={1.2} step={0.05} value={s.speechRate} onChange={(e) => update({ speechRate: +e.target.value })} />
          </label>
          <div className="row" style={{ alignSelf: 'end' }}>
            <button
              onClick={() =>
                speak('Hello! The elbow angle theta two is measured from the upper arm.', () => {}, { voiceName: s.voiceName, rate: s.speechRate })
              }
            >
              ▶ Test voice
            </button>
            <button onClick={stopSpeaking}>Stop</button>
          </div>
        </div>
      )}
    </div>
  );
}
