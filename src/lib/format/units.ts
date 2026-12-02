/**
 * Formatting helpers so numbers always show with units, and money in naira.
 */

/** ₦25,000 style. Whole naira by default. */
export function formatNaira(amount: number, decimals = 0): string {
  const sign = amount < 0 ? '−' : '';
  const fixed = Math.abs(amount).toFixed(decimals);
  const [whole, frac] = fixed.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}₦${grouped}${frac ? '.' + frac : ''}`;
}

const PREFIXES: [number, string][] = [
  [1e9, 'G'],
  [1e6, 'M'],
  [1e3, 'k'],
  [1, ''],
  [1e-3, 'm'],
  [1e-6, 'µ'],
  [1e-9, 'n'],
];

/**
 * Value with an SI prefix: formatSI(0.0047, 'F') → "4.7 mF".
 * `sig` = significant figures.
 */
export function formatSI(value: number, unit: string, sig = 3): string {
  if (value === 0) return `0 ${unit}`.trim();
  if (!Number.isFinite(value)) return `${value} ${unit}`.trim();
  const abs = Math.abs(value);
  const [factor, prefix] = PREFIXES.find(([f]) => abs >= f) ?? PREFIXES[PREFIXES.length - 1];
  const scaled = value / factor;
  const text = Number(scaled.toPrecision(sig)).toString();
  return `${text} ${prefix}${unit}`.trim();
}
