import { useEffect, useState } from 'react';
import { useSaveStatus } from '@/state/storage';

/** Shows "Saved ✓ just now" in the top bar, so she always knows work is safe. */
export function SaveIndicator() {
  const { status, lastSaved, error } = useSaveStatus();
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 15000); // refresh "x min ago"
    return () => clearInterval(id);
  }, []);

  let text = 'All changes saved on this device';
  if (status === 'saving') text = 'Saving…';
  else if (status === 'error') text = 'Could not save — export a backup in Settings';
  else if (lastSaved) text = `Saved ${ago(lastSaved)}`;

  return (
    <div className="save-indicator" data-status={status} role="status" aria-live="polite" title={error}>
      <span className="dot" aria-hidden />
      {text}
    </div>
  );
}

function ago(t: number) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
}
