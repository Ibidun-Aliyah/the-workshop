/**
 * AUTOSAVE
 * --------
 * Saves app data into IndexedDB (the browser's built-in database, which
 * survives closing the browser and power cuts).
 *
 * - Writes are "debounced": if lots of changes happen quickly (dragging a
 *   slider), we wait 400 ms after the last one and save once.
 * - When the tab is hidden or closed we save immediately.
 * - `useSaveStatus` drives the "Saved ✓" indicator in the top bar.
 * - If IndexedDB is unavailable (rare: some private windows), we fall back
 *   to localStorage.
 * - Safety net: IndexedDB saves are asynchronous, so a save started as the
 *   page closes might not finish. So on close we ALSO write the latest data
 *   synchronously to localStorage (an "emergency copy"). On the next start the
 *   emergency copy wins, and it is deleted once IndexedDB has caught up.
 */
import { del, get, set } from 'idb-keyval';
import { create } from 'zustand';
import type { StateStorage } from 'zustand/middleware';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export const useSaveStatus = create<{ status: SaveStatus; lastSaved: number | null; error?: string }>(() => ({
  status: 'idle',
  lastSaved: null,
}));

const DEBOUNCE_MS = 400;
let timer: ReturnType<typeof setTimeout> | null = null;
let pending: { name: string; value: string } | null = null;
let useLocal = false;
const emergencyKey = (name: string) => `${name}__emergency`;

async function write(name: string, value: string) {
  useSaveStatus.setState({ status: 'saving' });
  try {
    if (useLocal) localStorage.setItem(name, value);
    else await set(name, value);
    // IndexedDB now has the newest data, so the emergency copy isn't needed.
    if (!pending || pending.name !== name) localStorage.removeItem(emergencyKey(name));
    useSaveStatus.setState({ status: 'saved', lastSaved: Date.now(), error: undefined });
  } catch (e) {
    if (!useLocal) {
      // IndexedDB failed — try localStorage before giving up.
      useLocal = true;
      return write(name, value);
    }
    useSaveStatus.setState({ status: 'error', error: e instanceof Error ? e.message : String(e) });
  }
}

/** Save anything waiting right now (used when the tab hides or closes). */
export function flushSave() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (pending) {
    const p = pending;
    pending = null;
    try {
      localStorage.setItem(emergencyKey(p.name), p.value); // synchronous: survives an instant close
    } catch {
      /* storage full — the IndexedDB write below still runs */
    }
    void write(p.name, p.value);
  }
}

export const idbStorage: StateStorage = {
  async getItem(name) {
    const emergency = localStorage.getItem(emergencyKey(name));
    if (emergency) return emergency;
    try {
      const v = await get<string>(name);
      if (v !== undefined) return v;
    } catch {
      useLocal = true;
    }
    return localStorage.getItem(name);
  },
  setItem(name, value) {
    pending = { name, value };
    useSaveStatus.setState({ status: 'saving' });
    if (timer) clearTimeout(timer);
    timer = setTimeout(flushSave, DEBOUNCE_MS);
  },
  async removeItem(name) {
    try {
      await del(name);
    } catch {
      /* ignore */
    }
    localStorage.removeItem(name);
    localStorage.removeItem(emergencyKey(name));
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushSave();
  });
}

/**
 * Ask the browser to keep our data even when the disk is nearly full.
 * Installed apps (PWA) usually get this automatically.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
