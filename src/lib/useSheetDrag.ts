import { useCallback, useRef, type PointerEvent, type RefObject } from 'react'

/**
 * Swipe-down-to-dismiss for bottom sheets on touch screens.
 * Attach the returned handlers to the grabber and sheet header; drags past 110px
 * (or a quick flick) close the sheet, shorter drags spring back.
 */
export function useSheetDrag(sheet: RefObject<HTMLElement | null>, close: () => void) {
  const start = useRef<{ y: number; time: number } | null>(null)

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' || !window.matchMedia('(max-width: 720px)').matches) return
    if ((event.target as HTMLElement).closest('button, input, a')) return
    start.current = { y: event.clientY, time: performance.now() }
    event.currentTarget.setPointerCapture(event.pointerId)
    if (sheet.current) sheet.current.style.transition = 'none'
  }, [sheet])

  const onPointerMove = useCallback((event: PointerEvent<HTMLElement>) => {
    if (!start.current || !sheet.current) return
    const distance = Math.max(0, event.clientY - start.current.y)
    sheet.current.style.transform = `translateY(${distance}px)`
  }, [sheet])

  const finish = useCallback((event: PointerEvent<HTMLElement>) => {
    if (!start.current || !sheet.current) return
    const distance = Math.max(0, event.clientY - start.current.y)
    const speed = distance / Math.max(1, performance.now() - start.current.time)
    start.current = null
    const element = sheet.current
    element.style.transition = 'transform .32s cubic-bezier(.22, 1, .36, 1)'
    if (distance > 110 || (distance > 30 && speed > .6)) {
      element.style.transform = 'translateY(100%)'
      window.setTimeout(() => { close(); element.style.transform = ''; element.style.transition = '' }, 240)
    } else {
      element.style.transform = ''
      window.setTimeout(() => { element.style.transition = '' }, 320)
    }
  }, [sheet, close])

  return { onPointerDown, onPointerMove, onPointerUp: finish, onPointerCancel: finish }
}
