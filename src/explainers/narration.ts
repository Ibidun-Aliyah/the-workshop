/**
 * Narration with the browser's free, built-in text-to-speech (works offline
 * on Windows). Prefers a Nigerian, British or any English voice.
 */
let chosen: SpeechSynthesisVoice | null = null;

function pickVoice(): SpeechSynthesisVoice | null {
  if (chosen) return chosen;
  const voices = window.speechSynthesis?.getVoices() ?? [];
  const prefs = ['en-NG', 'en-GB', 'en-ZA', 'en-US'];
  for (const p of prefs) {
    const v = voices.find((x) => x.lang === p || x.lang.replace('_', '-') === p);
    if (v) return (chosen = v);
  }
  return (chosen = voices.find((v) => v.lang.startsWith('en')) ?? null);
}

export const speechAvailable = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Speaks text; calls onEnd when finished (or immediately if speech isn't available). */
export function speak(text: string, onEnd: () => void) {
  if (!speechAvailable()) return onEnd();
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) u.voice = v;
  u.rate = 0.95;
  u.onend = onEnd;
  u.onerror = onEnd;
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (speechAvailable()) window.speechSynthesis.cancel();
}
