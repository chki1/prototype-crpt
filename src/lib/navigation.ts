import type { IconName } from '../components/Icon'

// The four screens of the app. Each one is a tab on phones and a sidebar item on wide screens.
export type View = 'today' | 'markets' | 'convert' | 'banks'

export const VIEWS: { id: View; label: string; icon: IconName }[] = [
  { id: 'today', label: 'Today', icon: 'home' },
  { id: 'markets', label: 'Markets', icon: 'list' },
  { id: 'convert', label: 'Convert', icon: 'swap' },
  { id: 'banks', label: 'Banks', icon: 'bank' },
]

/** Reads the screen from the address bar, e.g. "#banks". Anything unknown opens Today. */
export function viewFromHash(hash: string): View {
  const id = hash.replace(/^#\/?/, '').toLowerCase()
  return VIEWS.some(v => v.id === id) ? id as View : 'today'
}

/** How far the content follows the finger while pulling to refresh (it resists, like native lists). */
export function pullDistance(dragged: number): number {
  if (!Number.isFinite(dragged) || dragged <= 0) return 0
  return Math.min(110, dragged * .45)
}

export const PULL_TRIGGER = 70
