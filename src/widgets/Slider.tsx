/** A labelled slider showing its value and unit. Used by all widgets. */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  dp = 0,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  dp?: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="field">
      <span>
        {label} = <span className="num">{value.toFixed(dp)}{unit && ` ${unit}`}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} />
    </label>
  );
}

/** Converts pointer position to SVG user coordinates (y up if flipY). */
export function svgPoint(svg: SVGSVGElement, clientX: number, clientY: number) {
  const m = svg.getScreenCTM();
  if (!m) return null;
  const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  return { x: p.x, y: p.y };
}
