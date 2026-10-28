import { useEffect, useId, useRef, type ReactNode } from 'react'
import { popSheet, pushSheet } from '../lib/sheets'
import { useSheetDrag } from '../lib/useSheetDrag'
import Icon from './Icon'

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode; className?: string; action?: ReactNode }

/**
 * One sheet for the whole app: slides up from the bottom on phones (swipe down, tap outside,
 * Esc or the back gesture closes it) and opens as a centered panel on wide screens.
 */
export default function Sheet({ open, onClose, title, children, className = '', action }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId(), titleId = useId()
  const close = useRef(onClose)
  close.current = onClose
  const drag = useSheetDrag(ref, () => close.current())

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) { dialog.showModal(); pushSheet(id, () => close.current()) }
    if (!open && dialog.open) { dialog.close(); popSheet(id) }
  }, [open, id])
  useEffect(() => () => popSheet(id), [id])

  return <dialog ref={ref} className={`sheet ${className}`} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); close.current() }}
    onClick={event => { if (event.target === event.currentTarget) close.current() }}>
    <div className="sheet-panel">
      <div className="sheet-top" {...drag}>
        <span className="sheet-grabber" aria-hidden="true" />
        <div className="sheet-header">
          <h2 id={titleId}>{title}</h2>
          {action}
          <button type="button" className="icon-button sheet-close" aria-label={`Close ${title}`} onClick={() => close.current()}><Icon name="close" size={18} /></button>
        </div>
      </div>
      <div className="sheet-body">{open ? children : null}</div>
    </div>
  </dialog>
}
