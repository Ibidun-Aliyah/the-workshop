/**
 * Narration with the browser's free, built-in text-to-speech.
 *
 * Honest note: the voices are whatever Windows/Chrome provide. Offline
 * "Microsoft …" voices sound robotic; "Google …" voices sound better but need
 * internet. So narration is OFF by default, captions always show, and she can
 * pick and test a voice in Settings.
 */
export const speechAvailable = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export interface VoiceInfo {
  name: string;
  lang: string;
  /** false = needs internet (e.g. Google voices). */
  offline: boolean;
}

/** English voices, best-sounding first (natural/neural/Google voices before plain ones). */
export function listVoices(): VoiceInfo[] {
  if (!speechAvailable()) return [];
  const score = (v: SpeechSynthesisVoice) =>
    (/natural|neural|online/i.test(v.name) ? 0 : /google/i.test(v.name) ? 1 : 2) * 10 +
    (['en-NG', 'en-GB', 'en-ZA', 'en-US'].indexOf(v.lang.replace('_', '-')) + 1 || 5);
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .sort((a, b) => score(a) - score(b))
    .map((v) => ({ name: v.name, lang: v.lang, offline: v.localService }));
}

/** Voices load asynchronously in Chrome; this calls back when they're ready. */
export function onVoicesReady(cb: () => void): () => void {
  if (!speechAvailable()) return () => {};
  window.speechSynthesis.addEventListener('voiceschanged', cb);
  cb();
  return () => window.speechSynthesis.removeEventListener('voiceschanged', cb);
}

function findVoice(name: string | null): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (name) {
    const v = voices.find((x) => x.name === name);
    if (v) return v;
  }
  const best = listVoices()[0];
  return best ? (voices.find((v) => v.name === best.name) ?? null) : null;
}

export interface SpeakOptions {
  voiceName?: string | null;
  rate?: number;
}

/** Speaks text; calls onEnd when finished (or immediately if speech isn't available). */
export function speak(text: string, onEnd: () => void, opts: SpeakOptions = {}) {
  if (!speechAvailable()) return onEnd();
  window.speechSynthesis.cancel();
  // Read maths symbols in a friendlier way.
  const spoken = text.replace(/\$/g, '').replace(/\\/g, '').replace(/_(\d)/g, ' $1');
  const u = new SpeechSynthesisUtterance(spoken);
  const v = findVoice(opts.voiceName ?? null);
  if (v) u.voice = v;
  u.rate = opts.rate ?? 0.85;
  u.onend = onEnd;
  u.onerror = onEnd;
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (speechAvailable()) window.speechSynthesis.cancel();
}
