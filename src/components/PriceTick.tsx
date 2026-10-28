import { useEffect, useRef, useState } from 'react'
import { formatNumber, formatPrice } from '../lib/money'

/** whole: drop decimals on large values (e.g. Bitcoin in tögrög) where cents add only noise. */
export default function PriceTick({ value, whole = false }: { value: number | null | undefined; whole?: boolean }) {
  const previous = useRef(value)
  const [direction, setDirection] = useState('')
  useEffect(() => {
    const old = previous.current; previous.current = value
    if (old == null || value == null || old === value) { setDirection(''); return }
    setDirection(value > old ? 'price-up' : 'price-down')
    const timer = window.setTimeout(() => setDirection(''), 800)
    return () => window.clearTimeout(timer)
  }, [value])
  return <span key={value ?? 'empty'} className={`price-tick ${direction}`}>{whole && value != null && value >= 100_000 ? formatNumber(value, 0) : formatPrice(value)}</span>
}
