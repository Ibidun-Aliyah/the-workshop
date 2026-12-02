/** WIDGET "circuit": Ohm's law I = V/R and power P = V·I. Dots move faster with more current. */
import { useEffect, useRef, useState } from 'react';
import { CircuitSvg } from './CircuitSvg';
import { Slider } from './Slider';
import type { WidgetProps } from './TwoLinkArmWidget';

// Resistor slider uses real "E12" values like the ones you can buy.
const E12 = [1, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];
const RESISTORS = [1, 10, 100, 1000].flatMap((d) => E12.map((v) => Number((v * d).toPrecision(2)))).filter((r) => r <= 4700);

export default function CircuitWidget({ props = {}, onValues }: WidgetProps) {
  const [V, setV] = useState((props.V as number) ?? 12);
  const [ri, setRi] = useState(() => Math.max(0, RESISTORS.indexOf((props.R as number) ?? 100)));
  const R = RESISTORS[ri];
  const I = V / R;
  const P = V * I;
  const [phase, setPhase] = useState(0);
  const raf = useRef(0);

  // Animate the current dots only while this widget is on screen.
  useEffect(() => {
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPhase((p) => (p + dt * Math.min(0.6, 0.05 + I * 0.25)) % 1);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [I]);

  useEffect(() => {
    onValues?.({ V, R, I, P });
  }, [V, R, I, P, onValues]);

  return (
    <div className="widget stack">
      <div className="widget-canvas">
        <CircuitSvg V={V} R={R} I={I} P={P} phase={phase} hot={P > 5} />
      </div>
      <div className="grid">
        <Slider label="Battery voltage V" value={V} min={1} max={24} step={0.5} dp={1} unit="V" onChange={setV} />
        <label className="field">
          <span>
            Resistor R = <span className="num">{R} Ω</span> <span className="muted small">(real E12 values)</span>
          </span>
          <input type="range" min={0} max={RESISTORS.length - 1} value={ri} onChange={(e) => setRi(+e.target.value)} aria-label="Resistor value" />
        </label>
        <div className="readout">
          I = <span className="num">{I < 1 ? `${(I * 1000).toFixed(1)} mA` : `${I.toFixed(3)} A`}</span>
          <br />P = <span className="num">{P < 1 ? `${(P * 1000).toFixed(1)} mW` : `${P.toFixed(2)} W`}</span>
        </div>
      </div>
      <p className="muted small" style={{ margin: 0 }}>
        Try: double V and watch I double. Then make R small — the resistor glows when it turns more than 5 W into heat (a normal ¼ W resistor
        would burn!).
      </p>
    </div>
  );
}
