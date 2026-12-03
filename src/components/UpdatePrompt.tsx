import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/**
 * When a new version of the app has been downloaded in the background, show a
 * small banner. Work is autosaved, so reloading is safe.
 */
export function UpdatePrompt() {
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  // "Works offline" is good news, not an alarm: show it briefly, then hide it.
  useEffect(() => {
    if (!offlineReady) return;
    const t = setTimeout(() => setOfflineReady(false), 6000);
    return () => clearTimeout(t);
  }, [offlineReady, setOfflineReady]);

  if (!offlineReady && !needRefresh) return null;
  return (
    <div className="toast" role="status">
      {needRefresh ? (
        <>
          <span>A new version of The Workshop is ready.</span>
          <span className="spacer" />
          <button className="primary" onClick={() => updateServiceWorker(true)}>
            Update now
          </button>
          <button onClick={() => setNeedRefresh(false)}>Later</button>
        </>
      ) : (
        <>
          <span>Saved for offline use. The Workshop now works without internet.</span>
          <button onClick={() => setOfflineReady(false)} aria-label="Close">
            ✕
          </button>
        </>
      )}
    </div>
  );
}
