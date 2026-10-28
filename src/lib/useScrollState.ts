import { useEffect, useState } from 'react'

/**
 * scrolled: content has moved under the top bar, so the bar shows its uniform glass backing (iOS 27).
 * compact: the reader is scrolling down, so the tab bar minimizes; it returns on any scroll up.
 */
export function useScrollState(threshold = 44) {
  const [state, setState] = useState({ scrolled: false, compact: false })
  useEffect(() => {
    let frame = 0, lastY = window.scrollY
    const measure = () => {
      frame = 0
      const y = Math.max(0, window.scrollY)
      const moved = y - lastY
      setState(previous => {
        const compact = Math.abs(moved) > 6 ? moved > 0 && y > 140 : previous.compact
        const scrolled = y > threshold
        return compact === previous.compact && scrolled === previous.scrolled ? previous : { scrolled, compact }
      })
      if (Math.abs(moved) > 6) lastY = y
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', onScroll) }
  }, [threshold])
  return state
}
