/**
 * A tiny router. The page is chosen by the part of the address after "#",
 * e.g. ".../the-workshop/#/settings". Hash addresses work on GitHub Pages and
 * offline without any server setup.
 */
import { useSyncExternalStore } from 'react';

function currentPath() {
  const h = window.location.hash.replace(/^#/, '');
  return h.startsWith('/') ? h : '/';
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function useRoute(): string {
  return useSyncExternalStore(subscribe, currentPath, () => '/');
}

export function navigate(path: string) {
  window.location.hash = path;
}

/** Splits "/lesson/k-fk" into ["lesson", "k-fk"]. */
export function routeParts(path: string): string[] {
  return path.split('/').filter(Boolean);
}
