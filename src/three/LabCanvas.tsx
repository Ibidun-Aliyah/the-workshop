/**
 * LabCanvas — the ONE way every 3D view in the app is created.
 * It applies the quality profile and renders on demand (only when something
 * changes), which keeps the laptop cool and the fans quiet.
 */
import { Canvas } from '@react-three/fiber';
import type { ReactNode } from 'react';
import { useSettings } from '@/state/store';
import { QUALITY } from './quality';

export function LabCanvas({ children, camera = [0.35, 0.3, 0.45] }: { children: ReactNode; camera?: [number, number, number] }) {
  const { quality } = useSettings();
  const q = QUALITY[quality];
  return (
    <Canvas
      key={quality /* recreate the renderer when quality changes (antialias can't change live) */}
      frameloop="demand"
      dpr={q.dpr}
      shadows={q.shadows}
      gl={{ antialias: q.antialias, powerPreference: 'low-power' }}
      camera={{ position: camera, fov: 45, near: 0.01, far: 50 }}
    >
      {children}
    </Canvas>
  );
}
