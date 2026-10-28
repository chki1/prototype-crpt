import { useRef, useState } from 'react'
import { CONVERTER_ASSETS } from '../config'
import type { Asset } from '../types'
import Icon from './Icon'
import Sheet from './Sheet'
import AssetBadge from './AssetBadge'

type Props = { value: string; onChange: (code: string) => void; label: string; options?: Asset[]; compact?: boolean }

/** A button showing the chosen asset; tapping it opens a searchable sheet of assets. */
export default function AssetPicker({ value, onChange, label, options = CONVERTER_ASSETS, compact = false }: Props) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState(''), [category, setCategory] = useState('all')
  const list = useRef<HTMLUListElement>(null)
  const selected = options.find(a => a.code === value) ?? options[0]
  const mixed = options.some(a => a.type === 'currency') && options.some(a => a.type === 'crypto')
  const search = query.trim().toLowerCase()
  const visible = options.filter(a => (!mixed || category === 'all' || a.type === category) && `${a.code} ${a.name}`.toLowerCase().includes(search))
  function show() { setQuery(''); setCategory('all'); setOpen(true) }
  function choose(code: string) { onChange(code); setOpen(false) }

  return <>
    <button type="button" className={`picker-button ${compact ? 'is-compact' : ''}`} aria-label={`${label}: ${selected.name}`} aria-haspopup="dialog" onClick={show}>
      <AssetBadge asset={selected} size={compact ? 'xs' : 's'} />
      <strong>{selected.code}</strong>
      <Icon name="chevron" size={14} />
    </button>
    <Sheet open={open} onClose={() => setOpen(false)} title={label} className="picker-sheet">
      <label className="search-field">
        <Icon name="search" size={18} />
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search" aria-label={`Search ${label.toLowerCase()}`} autoComplete="off" spellCheck={false} enterKeyHint="search"
          onKeyDown={event => {
            if (event.key === 'ArrowDown') { event.preventDefault(); list.current?.querySelector<HTMLButtonElement>('button')?.focus() }
            if (event.key === 'Enter' && visible.length) { event.preventDefault(); choose(visible[0].code) }
          }} />
      </label>
      {mixed && <div className="segmented" role="group" aria-label="Asset type">
        {[{ id: 'all', label: 'All' }, { id: 'currency', label: 'Currencies' }, { id: 'crypto', label: 'Crypto' }].map(c =>
          <button type="button" key={c.id} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.label}</button>)}
      </div>}
      <ul className="group list" ref={list} onKeyDown={event => {
        if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
        const buttons = [...(list.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
        const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
        event.preventDefault()
        buttons[(index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus()
      }}>
        {visible.map(asset => <li key={asset.code}>
          <button type="button" className="row" aria-pressed={asset.code === value} onClick={() => choose(asset.code)}>
            <AssetBadge asset={asset} />
            <span className="row-main"><strong>{asset.name}</strong><small>{asset.code}</small></span>
            {asset.code === value && <Icon name="check" size={20} className="row-check" />}
          </button>
        </li>)}
      </ul>
      {!visible.length && <p className="empty-note">No match for “{query.trim()}”. Try a code such as USD or BTC.</p>}
    </Sheet>
  </>
}
