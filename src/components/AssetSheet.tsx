import { useEffect, useMemo, useState } from 'react'
import { CONVERTER_ASSETS, MNT } from '../config'
import type { ChartSnapshot, Coin, FiatChartSnapshot, RateSnapshot } from '../types'
import { compactNumber, formatPrice, pricePerUnit, quoteDateLabel, usdToCurrency } from '../lib/money'
import { useRemoteResource } from '../lib/hooks'
import { haptic } from '../lib/haptics'
import AssetBadge from './AssetBadge'
import Change from './Change'
import Icon from './Icon'
import PriceChart from './PriceChart'
import PriceTick from './PriceTick'
import Sheet from './Sheet'

type Props = {
  code: string | null; onClose: () => void; fx: RateSnapshot | null; coins: Coin[]; displayCurrency: string
  refreshVersion: number; watched: boolean; onToggleWatch: (code: string) => void; onConvert: (code: string) => void; refreshQuotes: () => void
}

export default function AssetSheet(props: Props) {
  const asset = CONVERTER_ASSETS.find(a => a.code === props.code)
  const [shown, setShown] = useState(asset)
  useEffect(() => { if (asset) setShown(asset) }, [asset])
  const current = asset ?? shown
  return <Sheet open={!!asset} onClose={props.onClose} title={current?.name ?? 'Asset'} className="asset-sheet"
    action={current && current.code !== 'MNT' ? <button type="button" className={`icon-button star-button ${props.watched ? 'is-on' : ''}`} aria-pressed={props.watched}
      aria-label={props.watched ? `Remove ${current.name} from watchlist` : `Add ${current.name} to watchlist`} onClick={() => { haptic(); props.onToggleWatch(current.code) }}><Icon name="star" size={20} /></button> : null}>
    {current && <AssetDetail key={current.code} {...props} code={current.code} />}
  </Sheet>
}

const PERIODS = { crypto: [1, 7, 30], currency: [7, 30, 90] }

function AssetDetail({ code, fx, coins, displayCurrency, refreshVersion, onConvert, refreshQuotes }: Omit<Props, 'code'> & { code: string }) {
  const asset = CONVERTER_ASSETS.find(a => a.code === code) ?? MNT
  const crypto = asset.type === 'crypto'
  const quote = CONVERTER_ASSETS.find(a => a.code === displayCurrency) ?? MNT
  const cryptoQuote = quote.type === 'crypto'
  const periods = PERIODS[asset.type]
  const [period, setPeriod] = useState(crypto ? 7 : 30)
  const days = periods.includes(period) ? period : periods[1]
  // Currency history is published against MNT and other currencies; a crypto display asset uses the USD series.
  const historicalQuote = cryptoQuote ? 'USD' : displayCurrency
  const url = crypto ? `/api/market?resource=chart&coin=${asset.id}&days=${days}` : `/api/market?resource=fx-chart&currency=${code}&quote=${historicalQuote}&days=${days}`
  const key = crypto ? `chart:${asset.id}:${days}` : `fx-chart:${code}:${historicalQuote}:${days}`
  const chart = useRemoteResource<ChartSnapshot | FiatChartSnapshot>(url, key, crypto ? 900_000 : 3600_000)
  useEffect(() => { if (refreshVersion) chart.reload() }, [refreshVersion, chart.reload])

  const same = code === displayCurrency
  const multiplier = same ? 1 : crypto || cryptoQuote ? pricePerUnit('USD', displayCurrency, fx, coins) : 1
  const points = useMemo<[number, number][]>(() => multiplier == null ? [] : (chart.data?.points ?? []).flatMap(([time, price]) => {
    const value = same ? 1 : price * multiplier
    return Number.isFinite(value) && value > 0 ? [[time, value] as [number, number]] : []
  }), [chart.data, multiplier, same])
  const coin = coins.find(c => c.symbol.toUpperCase() === code)
  const first = points[0]?.[1], last = points.at(-1)?.[1]
  const price = crypto ? pricePerUnit(code, displayCurrency, fx, coins) : last ?? pricePerUnit(code, displayCurrency, fx, coins)
  const change = crypto ? coin?.change24h ?? null : first && last ? (last / first - 1) * 100 : null
  const values = points.map(p => p[1])
  const low = crypto ? usdToCurrency(coin?.low24hUsd, displayCurrency, fx, coins) : values.length ? Math.min(...values) : null
  const high = crypto ? usdToCurrency(coin?.high24hUsd, displayCurrency, fx, coins) : values.length ? Math.max(...values) : null
  const lastDate = chart.data?.points.at(-1)?.[0]
  const unavailable = multiplier == null
  const source = crypto ? coin?.live ? 'Live price' : coin?.stale ? 'Saved price' : 'Latest price'
    : lastDate ? `Daily rate · ${quoteDateLabel(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ulaanbaatar', year: 'numeric', month: '2-digit', day: '2-digit' }).format(lastDate))}` : 'Daily rate'
  const trend = change == null ? '' : change >= 0 ? 'is-up' : 'is-down'

  return <div className={`asset-detail ${trend}`}>
    <div className="detail-price">
      <AssetBadge asset={asset} size="l" />
      <div>
        <strong className="detail-value"><PriceTick value={price} whole /><span className="unit">{quote.symbol}</span></strong>
        <span className="detail-sub"><Change value={change} label={crypto ? 'in 24 hours' : `over ${days} days`} />{crypto && <span>24h</span>}<span className={coin?.live && crypto ? 'is-live-text' : ''}>{source}</span></span>
      </div>
    </div>

    <PriceChart key={`${code}:${days}:${displayCurrency}`} points={points} currency={quote} loading={chart.loading}
      error={unavailable ? `A current ${displayCurrency} rate isn’t available. Switch Settings → Prices shown in to MNT or USD.` : chart.error}
      retry={unavailable ? refreshQuotes : chart.reload} daily={!crypto} />

    <div className="segmented" role="group" aria-label="Chart period">
      {periods.map(d => <button type="button" key={d} aria-pressed={days === d} onClick={() => setPeriod(d)}>{d === 1 ? '1 day' : `${d} days`}</button>)}
    </div>

    <dl className="stats">
      <div><dt>{crypto ? '24h low' : 'Lowest'}</dt><dd>{formatPrice(low)}</dd></div>
      <div><dt>{crypto ? '24h high' : 'Highest'}</dt><dd>{formatPrice(high)}</dd></div>
      <div><dt>{crypto ? 'Market cap' : 'Rates shown'}</dt><dd>{crypto ? compactNumber(usdToCurrency(coin?.marketCapUsd, displayCurrency, fx, coins)) : points.length || '—'}</dd></div>
    </dl>

    <p className="footnote">{same ? `1 ${code} is always 1 ${code}.` : !crypto && !cryptoQuote ? 'Official daily rates. Weekends and holidays have no new rate.' : `Past prices are in USD, converted at today’s ${displayCurrency} rate, so older values are approximate.`}</p>

    {code !== displayCurrency && <button type="button" className="button-filled" onClick={() => onConvert(code)}><Icon name="swap" size={18} />Convert {code}</button>}
  </div>
}
