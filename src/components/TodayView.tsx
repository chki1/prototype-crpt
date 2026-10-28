import { ASSETS } from '../config'
import type { Asset, Coin, RateSnapshot } from '../types'
import { pricePerUnit, quoteDateLabel, rateLabel } from '../lib/money'
import AssetBadge from './AssetBadge'
import AssetRow from './AssetRow'
import Change from './Change'
import Icon from './Icon'
import PriceTick from './PriceTick'

type Props = {
  fx: RateSnapshot | null; coins: Coin[]; quote: Asset; watchlist: string[]
  liveCount: number; liveStatus: string; notice: string | null
  onOpen: (code: string) => void; onBrowse: () => void; onRetry: () => void
}

const KEY_RATES = ['USD', 'EUR', 'CNY', 'BTC']

export default function TodayView({ fx, coins, quote, watchlist, liveCount, liveStatus, notice, onOpen, onBrowse, onRetry }: Props) {
  const today = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ulaanbaatar', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())
  const coin = (code: string) => coins.find(c => c.symbol.toUpperCase() === code)
  const watched = ASSETS.filter(a => watchlist.includes(a.code))

  return <>
    <header className="large-title">
      <h1>Today</h1>
      <p>{today} · prices in {quote.code}</p>
    </header>

    <div className="status-row" role="status">
      <span className={`status-chip ${liveCount ? 'is-live' : ''}`}><span className="status-light" />{liveCount ? `Live · ${liveCount} coins` : liveStatus}</span>
      <span className="status-chip">{rateLabel(fx)} · {quoteDateLabel(fx?.quoteDate)}</span>
    </div>

    {notice && <div className="notice" role="status"><Icon name="info" size={18} /><p>{notice}</p><button type="button" className="text-button" onClick={onRetry}>Retry</button></div>}

    <section aria-labelledby="key-rates">
      <h2 className="section-title" id="key-rates">Key rates</h2>
      <div className="tiles">
        {KEY_RATES.map(code => {
          const asset = ASSETS.find(a => a.code === code)!
          const value = code === quote.code ? 1 : pricePerUnit(code, quote.code, fx, coins)
          return <button type="button" className="tile" key={code} onClick={() => onOpen(code)} aria-label={`${asset.name}: open details`}>
            <span className="tile-top"><AssetBadge asset={asset} size="s" /><span>{asset.code}</span></span>
            <strong className={`tile-price ${value != null && value >= 10_000_000 ? 'is-long' : ''}`}><PriceTick value={value} whole /><span className="unit">{quote.symbol}</span></strong>
            <span className="tile-foot">{asset.type === 'crypto' ? <Change value={coin(code)?.change24h} label="in 24 hours" /> : <>per 1 {code}</>}</span>
          </button>
        })}
      </div>
    </section>

    <section aria-labelledby="watchlist-title">
      <h2 className="section-title" id="watchlist-title">Watchlist</h2>
      {watched.length ? <ul className="group list">
        {watched.map(asset => <AssetRow key={asset.code} asset={asset} unit={quote.symbol}
          price={asset.code === quote.code ? 1 : pricePerUnit(asset.code, quote.code, fx, coins)}
          change={asset.type === 'crypto' ? coin(asset.code)?.change24h : null} live={coin(asset.code)?.live}
          onOpen={() => onOpen(asset.code)} />)}
      </ul> : <div className="empty-card">
        <Icon name="star" size={24} />
        <p>Your watchlist is empty. Open any asset and tap the star to keep it here.</p>
        <button type="button" className="button-tonal" onClick={onBrowse}>Browse markets</button>
      </div>}
    </section>
  </>
}
