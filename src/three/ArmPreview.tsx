/**
 * A small 3D preview: a low-poly bench with a two-link arm.
 * Move the sliders and the hand position is worked out with forward kinematics:
 *   x = L1·cos θ1 + L2·cos(θ1 + θ2)     (adding the two link vectors)
 *   y = L1·sin θ1 + L2·sin(θ1 + θ2)
 * (Full FK/IK lessons arrive in Phase 1 — this is just to check 3D runs well.)
 */
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { LabCanvas } from './LabCanvas';
import { QUALITY } from './quality';
import { useSettings } from '@/state/store';

const L1 = 0.12; // m
const L2 = 0.1; // m

function FrameCounter({ onFrame }: { onFrame: () => void }) {
  useFrame(onFrame);
  return null;
}

/** Ask for a new frame whenever the angles change (we render on demand). */
function Invalidate({ deps }: { deps: unknown[] }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [invalidate, ...deps]);
  return null;
}

function Arm({ t1, t2, segments }: { t1: number; t2: number; segments: number }) {
  const link = (len: number, color: string) => (
    <mesh position={[len / 2, 0, 0]}>
      <boxGeometry args={[len, 0.02, 0.012]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
  return (
    <group position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      {/* rotation makes the arm move in the bench's plane (x–z) */}
      {/* base: a short upright cylinder (rotated so it stands up in the bench frame) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.015]}>
        <cylinderGeometry args={[0.025, 0.03, 0.03, segments]} />
        <meshStandardMaterial color="#555b66" />
      </mesh>
      <group rotation={[0, 0, t1]}>
        {link(L1, '#4fb3bf')}
        <group position={[L1, 0, 0]} rotation={[0, 0, t2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.024, segments]} />
            <meshStandardMaterial color="#555b66" />
          </mesh>
          {link(L2, '#c084fc')}
          <mesh position={[L2, 0, 0]}>
            <sphereGeometry args={[0.012, segments, segments / 2]} />
            <meshStandardMaterial color="#ffb020" />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function ArmPreview() {
  const { quality } = useSettings();
  const q = QUALITY[quality];
  const [t1deg, setT1] = useState(30);
  const [t2deg, setT2] = useState(45);
  const frames = useRef(0);
  const [shownFrames, setShownFrames] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setShownFrames(frames.current), 500);
    return () => clearInterval(id);
  }, []);

  const t1 = (t1deg * Math.PI) / 180;
  const t2 = (t2deg * Math.PI) / 180;
  const x = L1 * Math.cos(t1) + L2 * Math.cos(t1 + t2);
  const y = L1 * Math.sin(t1) + L2 * Math.sin(t1 + t2);

  return (
    <div className="stack">
      <div className="canvas-wrap">
        <LabCanvas camera={[0.18, 0.3, 0.3]}>
          <color attach="background" args={['#20262e']} />
          <hemisphereLight args={['#ffffff', '#445', 1.2]} />
          <directionalLight position={[1, 2, 1]} intensity={1.5} castShadow={q.shadows} />
          {/* bench top */}
          <mesh position={[0, -0.01, 0]} receiveShadow={q.shadows}>
            <boxGeometry args={[0.5, 0.02, 0.5]} />
            <meshStandardMaterial color="#8a6a4a" />
          </mesh>
          <gridHelper args={[0.5, 10, '#6a5238', '#6a5238']} position={[0, 0.001, 0]} />
          <Arm t1={t1} t2={t2} segments={q.segments} />
          <OrbitControls makeDefault target={[0, 0.04, -0.06]} />
          <Invalidate deps={[t1, t2]} />
          <FrameCounter onFrame={() => (frames.current += 1)} />
        </LabCanvas>
      </div>
      <div className="grid">
        <label className="field">
          Shoulder θ1 = <span className="num">{t1deg}°</span>
          <input type="range" min={-180} max={180} value={t1deg} onChange={(e) => setT1(+e.target.value)} />
        </label>
        <label className="field">
          Elbow θ2 = <span className="num">{t2deg}°</span>
          <input type="range" min={-150} max={150} value={t2deg} onChange={(e) => setT2(+e.target.value)} />
        </label>
        <div className="card small">
          Hand at x = <span className="num">{(x * 100).toFixed(1)} cm</span>, y = <span className="num">{(y * 100).toFixed(1)} cm</span>
          <br />
          <span className="muted">
            L1 = {L1 * 100} cm, L2 = {L2 * 100} cm · frames drawn: <span className="num">{shownFrames}</span>
          </span>
        </div>
      </div>
      <p className="muted small">
        Drag to orbit, scroll to zoom. "Frames drawn" only goes up while something moves: that's render-on-demand saving your battery.
      </p>
    </div>
  );
}
