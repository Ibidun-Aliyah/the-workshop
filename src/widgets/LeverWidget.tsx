/** WIDGET "lever": torque = r × F × sin φ. */
import { useEffect, useState } from 'react';
import { LeverSvg } from './LeverSvg';
import { Slider } from './Slider';
import type { WidgetProps } from './TwoLinkArmWidget';

export default function LeverWidget({ props = {}, onValues }: WidgetProps) {
  const L = (props.L as number) ?? 0.3;
  const [r, setR] = useState((props.r as number) ?? 0.2);
  const [F, setF] = useState((props.F as number) ?? 20);
  const [phiDeg, setPhi] = useState((props.phi as number) ?? 90);
  const phi = (phiDeg * Math.PI) / 180;
  const Fperp = F * Math.sin(phi);
  const tau = r * Fperp;
  useEffect(() => {
    onValues?.({ r, F, phi: phiDeg, Fperp, tau });
  }, [r, F, phiDeg, Fperp, tau, onValues]);
  return (
    <div className="widget stack">
      <div className="widget-canvas">
        <LeverSvg L={L} r={r} F={F} phi={phi} />
      </div>
      <div className="grid">
        <Slider label="Distance from hinge r" value={r * 100} min={2} max={L * 100} unit="cm" onChange={(v) => setR(v / 100)} />
        <Slider label="Force F" value={F} min={0} max={50} unit="N" onChange={setF} />
        <Slider label="Angle to the bar φ" value={phiDeg} min={0} max={180} unit="°" onChange={setPhi} />
        <div className="readout">
          Useful part F⊥ = <span className="num">{Fperp.toFixed(2)} N</span>
          <br />
          Torque τ = <span className="num">{tau.toFixed(3)} N·m</span>
        </div>
      </div>
      <p className="muted small" style={{ margin: 0 }}>
        Try: push at 90°, then slide φ towards 0° (pushing along the bar). The torque drops to zero even though you push just as hard.
      </p>
    </div>
  );
}
