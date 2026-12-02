import { useEffect, useState } from 'react';
import type { Settings, ThemeId } from '@/state/types';

export interface ThemeInfo {
  id: ThemeId;
  name: string;
  description: string;
  /** Preview colours for the theme picker: [background, surface, accent, accent-2]. */
  swatch: [string, string, string, string];
}

export const THEMES: ThemeInfo[] = [
  { id: 'professional', name: 'Professional', description: 'Clean, calm engineering tool.', swatch: ['#f5f7f9', '#ffffff', '#1f6f78', '#3d5a80'] },
  { id: 'whimsy', name: 'Whimsy — Women in STEM', description: 'Purple, playful and rounded.', swatch: ['#faf5ff', '#ffffff', '#7c3aed', '#db2777'] },
  { id: 'blueprint', name: 'Blueprint', description: 'Grid paper and technical line work.', swatch: ['#0d3366', '#0a2a57', '#6fe3ff', '#ffffff'] },
  { id: 'pitwall', name: 'Pit Wall', description: 'Dense race-engineer telemetry panels.', swatch: ['#0a0c0f', '#12161b', '#00e08a', '#ffb020'] },
  { id: 'afrofuturist', name: 'Afrofuturist', description: 'Bold geometry in gold, terracotta and teal.', swatch: ['#17110d', '#221913', '#e3b23c', '#2bb3a8'] },
];

function systemPrefersDark() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

/** Resolves 'system' into 'light' or 'dark', and follows Windows if it changes. */
export function useResolvedMode(mode: Settings['colorMode']): 'light' | 'dark' {
  const [sysDark, setSysDark] = useState(systemPrefersDark);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return;
    const onChange = () => setSysDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return mode === 'system' ? (sysDark ? 'dark' : 'light') : mode;
}

/** Puts the theme on <html> so the CSS variables in themes.css apply everywhere. */
export function useApplyTheme(theme: ThemeId, mode: Settings['colorMode']) {
  const resolved = useResolvedMode(mode);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.mode = resolved;
    root.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    const bg = getComputedStyle(root).getPropertyValue('--surface').trim();
    if (meta && bg) meta.setAttribute('content', bg);
  }, [theme, resolved]);
  return resolved;
}
