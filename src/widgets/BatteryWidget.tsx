/**
 * WIDGET "battery": energy (Wh) = V × Ah, usable energy, runtime and C-rate.
 * Press "Simulate the night" to watch the battery drain hour by hour.
 */
import { useEffect, useRef, useState } from 'react';
import { BatterySvg } from './BatterySvg';
import { Slider } from './Slider';
import type { WidgetProps } from './TwoLinkArmWidget';

export default function BatteryWidget({ props = {}, onValues }: WidgetProps) {
  const [V, setV] = useState((props.V as number) ?? 12);
  const [Ah, setAh] = useState((props.Ah as number) ?? 100);
  const [P, setP] = useState((props.P as number) ?? 150);
  const [dod, setDod] = useState((props.dod as number) ?? 0.5);
  const eff = (props.eff as number) ?? 0.85;
  const Wh = V * Ah;
  const usable = Wh * dod * eff;
  const hours = usable / P;
  const I = P / (V * eff);
  const C = I / Ah;

  const [t, setT] = useState(0); // simulated hours
  const [running, setRunning] = useState(false);
  const raf = useRef(0);
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT((h) => {
        const next = h + dt * Math.max(0.5, hours / 6); // the whole night takes ~6 s
        if (next >= hours) {
          setRunning(false);
          return hours;
        }
        return next;
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [running, hours]);
  useEffect(() => {
    setT(0);
  }, [V, Ah, P, dod]);

  useEffect(() => {
    onValues?.({ V, Ah, P, dod, eff, Wh, usable, hours, I, C });
  }, [V, Ah, P, dod, eff, Wh, usable, hours, I, C, onValues]);

  const level = 1 - (t / hours) * dod;
  return (
    <div className="widget stack">
      <div className="widget-canvas">
        <BatterySvg
          level={level}
          dod={dod}
          rating={`${V} V · ${Ah} Ah · ${Wh} Wh`}
          load={P}
          status={t >= hours - 1e-9 && t > 0 ? `Stopped after ${hours.toFixed(1)} h` : `${t.toFixed(1)} h of ${hours.toFixed(1)} h`}
        />
      </div>
      <div className="row">
        <button className="primary" onClick={() => (t >= hours ? (setT(0), setRunning(true)) : setRunning(!running))}>
          {running ? '❚❚ Pause' : t > 0 && t < hours ? '▶ Resume' : '▶ Simulate the power cut'}
        </button>
        <span className="muted small">Inverter efficiency assumed {Math.round(eff * 100)}%.</span>
      </div>
      <div className="grid">
        <Slider label="Battery voltage" value={V} min={3} max={48} step={0.1} dp={1} unit="V" onChange={setV} />
        <Slider label="Capacity" value={Ah} min={2} max={200} unit="Ah" onChange={setAh} />
        <Slider label="Load (fan + TV + lights)" value={P} min={10} max={1000} step={10} unit="W" onChange={setP} />
        <Slider label="Depth of discharge (DoD)" value={dod * 100} min={20} max={100} step={5} unit="%" onChange={(v) => setDod(v / 100)} />
      </div>
      <div className="readout">
        Energy stored <span className="num">{Wh.toFixed(0)} Wh</span> · usable <span className="num">{usable.toFixed(0)} Wh</span> · runtime{' '}
        <span className="num">{hours.toFixed(2)} h</span> · battery current <span className="num">{I.toFixed(2)} A</span> · C-rate{' '}
        <span className="num">{C.toFixed(3)} C</span>
      </div>
    </div>
  );
}
