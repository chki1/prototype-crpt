import type { CSSProperties } from 'react'
import { VIEWS, type View } from '../lib/navigation'
import Icon from './Icon'

/**
 * Phone navigation: a floating glass tab bar with a sliding selection pill, and Search as its own
 * round button beside it (the iOS 26/27 layout; Android 17's floating toolbar works the same way).
 * While reading down a screen the bar minimizes; scrolling up brings it back.
 */
export default function TabBar({ view, compact, onSelect, onSearch }: { view: View; compact: boolean; onSelect: (view: View) => void; onSearch: () => void }) {
  const index = VIEWS.findIndex(v => v.id === view)
  return <div className={`tab-dock ${compact ? 'is-compact' : ''}`}>
    <nav className="tab-bar glass" aria-label="Screens" style={{ '--tab-index': index, '--tab-count': VIEWS.length } as CSSProperties}>
      <span className="tab-pill" aria-hidden="true" />
      {VIEWS.map(item => <button type="button" key={item.id} className={item.id === view ? 'is-active' : ''} aria-current={item.id === view ? 'page' : undefined} onClick={() => onSelect(item.id)}>
        <Icon name={item.icon} size={23} />
        <span>{item.label}</span>
      </button>)}
    </nav>
    <button type="button" className="search-button glass" aria-label="Search markets" onClick={onSearch}><Icon name="search" size={22} /></button>
  </div>
}
