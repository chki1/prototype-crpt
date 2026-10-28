/** A percentage change as a small colored pill: green up, red down. */
export default function Change({ value, label }: { value: number | null | undefined; label?: string }) {
  if (value == null || !Number.isFinite(value)) return null
  const up = value >= 0
  return <span className={`change ${up ? 'is-up' : 'is-down'}`} aria-label={`${up ? 'Up' : 'Down'} ${Math.abs(value).toFixed(2)} percent${label ? ` ${label}` : ''}`}>
    {up ? '+' : '−'}{Math.abs(value).toFixed(2)}%
  </span>
}
