import { useEffect, useRef, useState } from 'react'
import { openSheetCount } from './sheets'
import { PULL_TRIGGER, pullDistance } from './navigation'

/** Pull down at the top of a screen to refresh, as in native lists. Touch screens only. */
export function usePullToRefresh(onRefresh: () => void) {
  const [pull, setPull] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const start = useRef<number | null>(null)
  const latest = useRef(onRefresh)
  latest.current = onRefresh

  useEffect(() => {
    let current = 0
    const down = (event: TouchEvent) => {
      start.current = window.scrollY <= 0 && openSheetCount() === 0 && event.touches.length === 1 ? event.touches[0].clientY : null
    }
    const move = (event: TouchEvent) => {
      if (start.current == null) return
      if (window.scrollY > 0) { start.current = null; current = 0; setPull(0); return }
      current = pullDistance(event.touches[0].clientY - start.current)
      setPull(current)
    }
    const up = () => {
      if (start.current == null) return
      start.current = null
      if (current >= PULL_TRIGGER) {
        setRefreshing(true)
        latest.current()
        window.setTimeout(() => setRefreshing(false), 900)
      }
      current = 0
      setPull(0)
    }
    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchmove', move, { passive: true })
    window.addEventListener('touchend', up)
    window.addEventListener('touchcancel', up)
    return () => {
      window.removeEventListener('touchstart', down)
      window.removeEventListener('touchmove', move)
      window.removeEventListener('touchend', up)
      window.removeEventListener('touchcancel', up)
    }
  }, [])

  return { pull, refreshing }
}
