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

  if (!offlineReady && !needRefresh) return null;
  return (
    <div className="banner" role="status" style={{ margin: '12px 20px 0' }}>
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
          <span>✓ The Workshop now works offline.</span>
          <span className="spacer" />
          <button onClick={() => setOfflineReady(false)}>OK</button>
        </>
      )}
    </div>
  );
}
