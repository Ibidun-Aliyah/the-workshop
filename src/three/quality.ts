/**
 * QUALITY MODES for 3D views.
 *
 * Low (default) must stay smooth on integrated graphics with 4 GB RAM:
 *  - pixel ratio capped at 1 (draw at normal resolution, not "retina")
 *  - no antialiasing, no shadows
 *  - render only when something changes ("demand" frameloop)
 */
import type { QualityMode } from '@/state/types';

export interface QualityProfile {
  /** [min, max] device pixel ratio. */
  dpr: [number, number];
  antialias: boolean;
  shadows: boolean;
  /** Segments for round shapes — fewer = lighter. */
  segments: number;
  /** Max simulation steps per second while a sim is running. */
  physicsHz: number;
}

export const QUALITY: Record<QualityMode, QualityProfile> = {
  low: { dpr: [1, 1], antialias: false, shadows: false, segments: 12, physicsHz: 120 },
  medium: { dpr: [1, 1.5], antialias: true, shadows: false, segments: 20, physicsHz: 240 },
  high: { dpr: [1, 2], antialias: true, shadows: true, segments: 32, physicsHz: 500 },
};
