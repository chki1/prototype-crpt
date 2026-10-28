import { useEffect, useRef, useState } from 'react'
import { ASSETS } from '../config'
import type { Asset, Coin, RateSnapshot } from '../types'
import { pricePerUnit } from '../lib/money'
import AssetRow from './AssetRow'
import Icon from './Icon'

type Props = { fx: RateSnapshot | null; coins: Coin[]; quote: Asset; focusSearch: number; onOpen: (code: string) => void }
type Filter = 'all' | 'currency' | 'crypto'

export default function MarketsView({ fx, coins, quote, focusSearch, onOpen }: Props) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => { if (focusSearch) search.current?.focus() }, [focusSearch])
  const words = query.trim().toLowerCase()
  const visible = ASSETS.filter(a => (filter === 'all' || a.type === filter) && `${a.code} ${a.name}`.toLowerCase().includes(words))
  const coin = (code: string) => coins.find(c => c.symbol.toUpperCase() === code)

  return <>
    <header className="large-title">
      <h1>Markets</h1>
      <p>{ASSETS.length} assets, priced per 1 unit in {quote.code}</p>
    </header>

    <div className="list-controls">
      <label className="search-field">
        <Icon name="search" size={18} />
        <input ref={search} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search currencies and coins" aria-label="Search currencies and coins" autoComplete="off" spellCheck={false} enterKeyHint="search" />
        {query && <button type="button" className="clear-button" aria-label="Clear search" onClick={() => { setQuery(''); search.current?.focus() }}><Icon name="close" size={14} /></button>}
      </label>
      <div className="segmented" role="group" aria-label="Show">
        {([['all', 'All'], ['currency', 'Currencies'], ['crypto', 'Crypto']] as const).map(([id, label]) =>
          <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}
      </div>
    </div>

    {visible.length ? <ul className="group list">
      {visible.map(asset => <AssetRow key={asset.code} asset={asset} unit={quote.symbol}
        price={asset.code === quote.code ? 1 : pricePerUnit(asset.code, quote.code, fx, coins)}
        change={asset.type === 'crypto' ? coin(asset.code)?.change24h : null} live={coin(asset.code)?.live}
        onOpen={() => onOpen(asset.code)} />)}
    </ul> : <div className="empty-card">
      <Icon name="search" size={24} />
      <p>Nothing matches “{query.trim()}”. Try a code such as USD, EUR or BTC.</p>
      <button type="button" className="button-tonal" onClick={() => { setQuery(''); setFilter('all') }}>Show all assets</button>
    </div>}
    <p className="footnote">Currencies use the latest daily rate. Crypto prices update live while this page is open.</p>
  </>
}
