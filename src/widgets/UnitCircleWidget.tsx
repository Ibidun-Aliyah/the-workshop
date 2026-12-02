/** WIDGET "unit-circle": drag the point round the circle; optionally rotate it by α. */
import { useEffect, useState } from 'react';
import { CircleSvg } from './CircleSvg';
import { Slider } from './Slider';
import type { WidgetProps } from './TwoLinkArmWidget';

export default function UnitCircleWidget({ props = {}, onValues }: WidgetProps) {
  const [R, setR] = useState((props.R as number) ?? 0.1);
  const [thetaDeg, setTheta] = useState((props.theta as number) ?? 30);
  const [alphaDeg, setAlpha] = useState((props.alpha as number) ?? 60);
  const showRotation = props.rotation !== false;
  const t = (thetaDeg * Math.PI) / 180;
  const a = (alphaDeg * Math.PI) / 180;
  const x = R * Math.cos(t);
  const y = R * Math.sin(t);
  const xr = x * Math.cos(a) - y * Math.sin(a);
  const yr = x * Math.sin(a) + y * Math.cos(a);

  useEffect(() => {
    onValues?.({ R, theta: thetaDeg, alpha: alphaDeg, x, y, xr, yr });
  }, [R, thetaDeg, alphaDeg, x, y, xr, yr, onValues]);

  return (
    <div className="widget stack">
      <div className="widget-canvas">
        <CircleSvg R={R} theta={t} alpha={a} showRotated={showRotation} onDragAngle={(th) => setTheta(Math.round((th * 180) / Math.PI))} />
      </div>
      <p className="muted small" style={{ margin: 0 }}>
        Drag on the picture to move the orange point. Green = across (cos) part, red = up (sin) part.
        {showRotation && ' The second arm is the same point rotated by α.'}
      </p>
      <div className="grid">
        <Slider label="Angle θ" value={thetaDeg} min={-180} max={180} unit="°" onChange={setTheta} />
        <Slider label="Radius R" value={R * 100} min={2} max={20} unit="cm" onChange={(v) => setR(v / 100)} />
        {showRotation && <Slider label="Rotate by α" value={alphaDeg} min={-180} max={180} unit="°" onChange={setAlpha} />}
        <div className="readout">
          x = <span className="num">{(x * 100).toFixed(2)} cm</span>, y = <span className="num">{(y * 100).toFixed(2)} cm</span>
          {showRotation && (
            <>
              <br />
              after rotating: x′ = <span className="num">{(xr * 100).toFixed(2)} cm</span>, y′ = <span className="num">{(yr * 100).toFixed(2)} cm</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
