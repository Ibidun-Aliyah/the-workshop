import { lazy, Suspense } from 'react';
import { useSettings } from '@/state/store';

// The 3D libraries (~250 KB gzipped) load only when this page opens.
const ArmPreview = lazy(() => import('@/three/ArmPreview'));

export function WorkshopPreview() {
  const { quality } = useSettings();
  return (
    <div className="stack">
      <h1>Workshop (3D preview)</h1>
      <p className="muted">
        A quick test that 3D runs smoothly on your laptop. Quality: <strong>{quality}</strong> (change it in Settings). The full Workshop
        arrives in Phase 2.
      </p>
      <Suspense fallback={<div className="card">Loading 3D bench…</div>}>
        <ArmPreview />
      </Suspense>
    </div>
  );
}
