import { useId } from 'react'
import type { ResolvedTheme, ThemePreference } from '../lib/theme'
import { haptic } from '../lib/haptics'
import AssetPicker from './AssetPicker'
import Icon from './Icon'
import Sheet from './Sheet'

type Props = {
  open: boolean; onClose: () => void
  displayCurrency: string; onDisplayCurrency: (code: string) => void
  preference: ThemePreference; resolved: ResolvedTheme; selectTheme: (mode: ThemePreference) => void
  glass: number; onGlass: (value: number) => void
  motion: boolean; onMotion: (value: boolean) => void
}

const SOURCES = [
  { name: 'Bank of Mongolia', use: 'Daily reference rates and currency charts', url: 'https://www.mongolbank.mn/mn/currency-rates' },
  { name: 'Golomt Bank', use: 'Golomt buy and sell prices', url: 'https://www.golomtbank.com/exchange' },
  { name: 'Trade and Development Bank', use: 'TDB buy and sell prices; backup daily rate', url: 'https://www.tdbm.mn/mn/exchange-rates' },
  { name: 'Kraken', use: 'Live crypto prices', url: 'https://docs.kraken.com/exchange/api-reference/spot-websocket-v2/ticker' },
  { name: 'CoinGecko', use: 'Crypto charts and market caps', url: 'https://www.coingecko.com/en/api' },
]

export default function SettingsSheet(props: Props) {
  const glassId = useId(), motionId = useId()
  return <Sheet open={props.open} onClose={props.onClose} title="Settings" className="settings-sheet">
    <h3 className="group-title">Display</h3>
    <div className="group">
      <div className="setting-row">
        <span><strong>Prices shown in</strong><small>Used across Today and Markets</small></span>
        <AssetPicker label="Prices shown in" value={props.displayCurrency} onChange={props.onDisplayCurrency} compact />
      </div>
      <div className="setting-row is-stacked">
        <span><strong>Appearance</strong><small>{props.preference === 'system' ? `Matches your device (now ${props.resolved})` : `Always ${props.preference}`}</small></span>
        <div className="segmented" role="group" aria-label="Appearance">
          {(['system', 'light', 'dark'] as const).map(mode => <button type="button" key={mode} aria-pressed={props.preference === mode} onClick={() => { haptic(); props.selectTheme(mode) }}>
            {mode === 'system' && <span className={`auto-light ${props.preference === 'system' ? 'is-on' : ''}`} aria-hidden="true" />}{mode === 'system' ? 'Auto' : mode === 'light' ? 'Light' : 'Dark'}
          </button>)}
        </div>
      </div>
      <div className="setting-row is-stacked">
        <label htmlFor={glassId}><strong>Glass</strong><small>How see-through the bars are</small></label>
        <div className="slider-row">
          <span>Clear</span>
          <input id={glassId} type="range" min={0} max={100} step={5} value={props.glass} onChange={event => props.onGlass(Number(event.target.value))} aria-valuetext={`${props.glass}% tinted`} />
          <span>Tinted</span>
        </div>
      </div>
      <div className="setting-row">
        <label htmlFor={motionId}><strong>Animations</strong><small>Turn off for less movement</small></label>
        <input id={motionId} type="checkbox" role="switch" className="switch" checked={props.motion} onChange={event => { haptic(); props.onMotion(event.target.checked) }} />
      </div>
    </div>

    <h3 className="group-title">Where the numbers come from</h3>
    <ul className="group list">
      {SOURCES.map(source => <li key={source.name}>
        <a className="row" href={source.url} target="_blank" rel="noreferrer">
          <span className="row-main"><strong>{source.name}</strong><small>{source.use}</small></span>
          <Icon name="external" size={16} className="row-trailing" />
        </a>
      </li>)}
    </ul>
    <p className="footnote">Currency prices are daily rates, not live trades. If Bank of Mongolia is unavailable, TDB’s transfer sell price is used and labeled “Bank sell”. Conversions are estimates; a bank’s buy and sell prices differ. Times are Ulaanbaatar time (UTC+8).</p>
    <p className="footnote">Your watchlist and settings stay in this browser. On the live site, Vercel counts page views and page speed; amounts you convert are not sent.</p>
  </Sheet>
}
