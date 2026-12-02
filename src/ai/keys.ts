/**
 * AI tutor API keys.
 *
 * Keys are kept ONLY in this browser's localStorage, under their own names,
 * separate from progress data. They are never exported in backups, never
 * logged, and never sent anywhere except the provider they belong to
 * (Anthropic for Claude, Google for Gemini) — that wiring arrives in Phase 4.
 */
import type { AiProvider } from '@/state/types';

type KeyedProvider = Exclude<AiProvider, 'off'>;
const storageName = (p: KeyedProvider) => `workshop.apikey.${p}`;

export function getApiKey(p: KeyedProvider): string {
  try {
    return localStorage.getItem(storageName(p)) ?? '';
  } catch {
    return '';
  }
}

export function setApiKey(p: KeyedProvider, key: string) {
  const trimmed = key.trim();
  if (trimmed) localStorage.setItem(storageName(p), trimmed);
  else localStorage.removeItem(storageName(p));
}

/** Shows only the last 4 characters, e.g. "••••••a1B2". */
export function maskKey(key: string): string {
  if (!key) return '';
  return '••••••' + key.slice(-4);
}
