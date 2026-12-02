/**
 * Explainer scenes. Each scene is drawn from code (no video files), so it
 * works offline and weighs almost nothing. A scene gets `t` = progress
 * through the scene from 0 to 1, and its props from the explainer JSON.
 */
import type { ComponentType } from 'react';
import { ArmSvg } from '@/widgets/ArmSvg';
import { forwardKinematics, inverseKinematics, rad, type Point } from '@/lib/kinematics/twoLink';
import { CircleSvg } from '@/widgets/CircleSvg';
import { LeverSvg } from '@/widgets/LeverSvg';
import { CircuitSvg } from '@/widgets/CircuitSvg';
import { BatterySvg } from '@/widgets/BatterySvg';

export interface SceneProps {
  t: number;
  props?: Record<string, unknown>;
}

const L1 = 0.12;
const L2 = 0.1;
const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));

function TitleScene({ t, props = {} }: SceneProps) {
  return (
    <div className="scene-title" style={{ opacity: Math.min(1, t * 4) }}>
      <div className="scene-title-icon" aria-hidden>
        {(props.icon as string) ?? '🤖'}
      </div>
      <h2>{props.title as string}</h2>
      {props.subtitle ? <p className="muted">{props.subtitle as string}</p> : null}
    </div>
  );
}

/** Points along a 10 cm square, for the "draw a square" scene. */
function squarePath(u: number): Point {
  const c: Point[] = [
    { x: 0.08, y: 0.05 },
    { x: 0.18, y: 0.05 },
    { x: 0.18, y: 0.15 },
    { x: 0.08, y: 0.15 },
  ];
  const s = (u % 1) * 4;
  const i = Math.floor(s);
  const f = s - i;
  const a = c[i];
  const b = c[(i + 1) % 4];
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

function ArmScene({ t, props = {} }: SceneProps) {
  const anim = (props.anim as string) ?? 'idle';
  let t1 = rad(35);
  let t2 = rad(50);
  let extra: Partial<Parameters<typeof ArmSvg>[0]> = {};
  const view: [number, number, number, number] = [-25, 25, -8, 25];

  switch (anim) {
    case 'shoulder-sweep':
      t1 = rad(70 * ease(t * 1.2));
      t2 = 0;
      break;
    case 'elbow-sweep':
      t1 = rad(30);
      t2 = rad(80 * ease(t * 1.2));
      break;
    case 'vectors':
      t1 = rad(30);
      t2 = rad(45);
      extra = { showVectors: true, showAngles: t < 0.3 };
      break;
    case 'components':
      t1 = rad(30);
      t2 = rad(45);
      extra = { showComponents: t > 0.15, showVectors: true, showAngles: false };
      break;
    case 'trace': {
      const trail: Point[] = [];
      const pose = (u: number) => ({ a: rad(40 + 30 * Math.sin(u * 2 * Math.PI)), b: rad(60 + 40 * Math.sin(u * 4 * Math.PI)) });
      for (let i = 0; i <= 60; i++) {
        const u = (t * i) / 60;
        const p = pose(u);
        trail.push(forwardKinematics(L1, L2, p.a, p.b).hand);
      }
      const p = pose(t);
      t1 = p.a;
      t2 = p.b;
      extra = { trail, showAngles: false };
      break;
    }
    case 'target':
      t1 = rad(90);
      t2 = rad(-60);
      extra = { target: { x: 0.15, y: 0.08 }, showAngles: false };
      break;
    case 'reach': {
      const stretched = t < 0.5;
      t1 = rad(180 * ease(stretched ? t * 2 : (t - 0.5) * 2));
      t2 = stretched ? 0 : rad(180);
      extra = { showReach: t > 0.1, showAngles: false };
      break;
    }
    case 'triangle': {
      const s = inverseKinematics(L1, L2, 0.15, 0.08, 'up')!;
      t1 = s.t1;
      t2 = s.t2;
      extra = { showTriangle: true, target: { x: 0.15, y: 0.08 }, showAngles: t > 0.5 };
      break;
    }
    case 'two-solutions': {
      const up = Math.floor(t * 4) % 2 === 0;
      const s = inverseKinematics(L1, L2, 0.15, 0.08, up ? 'up' : 'down')!;
      const o = inverseKinematics(L1, L2, 0.15, 0.08, up ? 'down' : 'up')!;
      t1 = s.t1;
      t2 = s.t2;
      extra = { target: { x: 0.15, y: 0.08 }, ghost: { t1: o.t1, t2: o.t2 }, showAngles: false };
      break;
    }
    case 'ik-square': {
      const trail: Point[] = [];
      for (let i = 0; i <= 80; i++) trail.push(squarePath((t * i) / 80));
      const target = squarePath(t);
      const s = inverseKinematics(L1, L2, target.x, target.y, 'up')!;
      t1 = s.t1;
      t2 = s.t2;
      extra = { trail, showAngles: false };
      break;
    }
    default:
      t1 = rad(35 + 5 * Math.sin(t * 6));
      t2 = rad(50 + 5 * Math.cos(t * 6));
  }
  return <ArmSvg L1={L1} L2={L2} t1={t1} t2={t2} view={view} height={300} {...extra} />;
}

function CircleScene({ t, props = {} }: SceneProps) {
  const anim = (props.anim as string) ?? 'sweep';
  if (anim === 'rotate') return <CircleSvg R={0.1} theta={rad(30)} alpha={rad(60 * ease(t * 1.3))} showRotated showTriangle={false} />;
  if (anim === 'fixed') return <CircleSvg R={0.1} theta={rad(30)} />;
  return <CircleSvg R={0.1} theta={rad(360 * t)} />;
}

function LeverScene({ t, props = {} }: SceneProps) {
  const anim = (props.anim as string) ?? 'distance';
  if (anim === 'angle') return <LeverSvg L={0.3} r={0.25} F={30} phi={rad(90 - 85 * ease(t * 1.2))} />;
  if (anim === 'servo') return <LeverSvg L={0.3} r={0.05 + 0.2 * ease(t * 1.2)} F={20} phi={rad(90)} />;
  return <LeverSvg L={0.3} r={0.05 + 0.22 * ease(t * 1.2)} F={30} phi={rad(90)} />;
}

function CircuitScene({ t, props = {} }: SceneProps) {
  const anim = (props.anim as string) ?? 'flow';
  let V = 12;
  let R = 100;
  if (anim === 'voltage') V = 6 + 6 * ease(t * 1.3);
  if (anim === 'resistance') R = 100 - 90 * ease(t * 1.3);
  if (anim === 'heat') R = 10 - 8 * ease(t * 1.3);
  const I = V / R;
  return <CircuitSvg V={V} R={R} I={I} P={V * I} phase={(t * (2 + I * 4)) % 1} hot={V * I > 5} height={280} />;
}

function BatteryScene({ t, props = {} }: SceneProps) {
  const anim = (props.anim as string) ?? 'drain';
  const dod = (props.dod as number) ?? 1;
  const fast = anim === 'fast';
  const level = 1 - dod * Math.min(1, ease(t * 1.1));
  const hours = fast ? 0.5 : 10;
  return (
    <BatterySvg
      level={level}
      dod={dod}
      rating={(props.rating as string) ?? '12 V · 100 Ah'}
      load={(props.load as number) ?? (fast ? 1200 : 60)}
      status={`${(hours * Math.min(1, ease(t * 1.1))).toFixed(1)} h`}
      height={280}
    />
  );
}

export const scenes: Record<string, ComponentType<SceneProps>> = {
  title: TitleScene,
  arm: ArmScene,
  circle: CircleScene,
  lever: LeverScene,
  circuit: CircuitScene,
  battery: BatteryScene,
};
export const sceneNames = Object.keys(scenes);
