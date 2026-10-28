import { useCallback, useEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { ASSETS, CRYPTOS, DISPLAY_CURRENCIES, SITE_NAME } from './config'
import type { CryptoSnapshot, RateSnapshot } from './types'
import { normalizeDisplayCurrency, type DisplayCurrency } from './lib/money'
import { useRemoteResource, useStoredState } from './lib/hooks'
import { useTheme } from './lib/useTheme'
import { useLivePrices } from './lib/useLivePrices'
import { VIEWS, viewFromHash, PULL_TRIGGER, type View } from './lib/navigation'
import { haptic } from './lib/haptics'
import { afterSheetsClose } from './lib/sheets'
import { usePullToRefresh } from './lib/usePullToRefresh'
import { useScrollState } from './lib/useScrollState'
import Icon from './components/Icon'
import AssetPicker from './components/AssetPicker'
import TabBar from './components/TabBar'
import TodayView from './components/TodayView'
import MarketsView from './components/MarketsView'
import ConvertView from './components/ConvertView'
import BanksView from './components/BanksView'
import AssetSheet from './components/AssetSheet'
import SettingsSheet from './components/SettingsSheet'

type TransitionDocument = Document & { startViewTransition?: (update: () => void) => unknown }

export default function App() {
  const appearance = useTheme()
  const [storedCurrency, setDisplayCurrency] = useStoredState<DisplayCurrency>('prototype-crpt:display-currency', 'MNT')
  const displayCurrency = normalizeDisplayCurrency(storedCurrency)
  const quote = DISPLAY_CURRENCIES.find(c => c.code === displayCurrency)!
  const fx = useRemoteResource<RateSnapshot>('/api/market?resource=rates&feed=auto-v1', 'rates:auto-v1', 900_000)
  const crypto = useRemoteResource<CryptoSnapshot>('/api/market?resource=crypto', 'crypto', 300_000)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [view, setView] = useState<View>(() => viewFromHash(window.location.hash))
  const [storedWatchlist, setWatchlist] = useStoredState<string[]>('prototype-crpt:watchlist', ['USD', 'EUR', 'BTC'])
  const watchlist = Array.isArray(storedWatchlist) ? storedWatchlist.filter(c => ASSETS.some(a => a.code === c)) : []
  const [motion, setMotion] = useStoredState('prototype-crpt:motion', true)
  const [glass, setGlass] = useStoredState('prototype-crpt:glass', 60)
  const [detail, setDetail] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [convertRequest, setConvertRequest] = useState({ code: 'USD', to: displayCurrency, nonce: 0 })
  const [focusSearch, setFocusSearch] = useState(0)
  const { scrolled, compact } = useScrollState()

  const referenceCoins = useMemo(() => crypto.data?.coins ?? [], [crypto.data])
  const live = useLivePrices(referenceCoins, crypto.fromCache || !!crypto.data?.stale || !!crypto.error)
  const coins = live.coins
  const liveCount = coins.filter(c => c.live).length
  const liveLabel = { connecting: 'Connecting…', live: 'Live', reconnecting: 'Reconnecting…', offline: 'Offline', paused: 'Paused', unsupported: 'Latest prices' }[live.status]
  const forexStale = !!fx.data && (fx.fromCache || !!fx.data.stale || Date.now() - Date.parse(fx.data.updatedAt) > (fx.data.rateType === 'bank-transfer-sell' ? 86400_000 : 7 * 86400_000))
  const cryptoStale = coins.some(c => c.stale)
  const busy = fx.loading || crypto.loading
  const notice = fx.error ? `${fx.data ? 'Showing saved currency rates. ' : ''}${fx.error}`
    : crypto.error && liveCount < CRYPTOS.length ? `${coins.length ? 'Some crypto prices are saved. ' : ''}${crypto.error}`
    : forexStale ? 'Currency rates are from an older saved quote. Pull down to refresh.' : null
  const reduceMotion = !motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const scrollBehavior: ScrollBehavior = reduceMotion ? 'instant' : 'smooth'

  const refresh = useCallback(() => { fx.reload(); crypto.reload(); setRefreshVersion(v => v + 1); live.reconnect() }, [fx.reload, crypto.reload, live.reconnect])
  const { pull, refreshing } = usePullToRefresh(refresh)

  useEffect(() => { document.documentElement.dataset.motion = motion ? 'on' : 'off' }, [motion])
  // iOS 27-style glass control: 0 is the clearest glass, 100 fully tinted.
  useEffect(() => { document.documentElement.style.setProperty('--glass-alpha', (0.4 + Math.min(100, Math.max(0, Number(glass) || 0)) / 100 * 0.52).toFixed(2)) }, [glass])
  useEffect(() => {
    const sync = () => setView(viewFromHash(window.location.hash))
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName ?? '') && !document.querySelector('dialog[open]')) { event.preventDefault(); openSearch() }
    }
    document.addEventListener('keydown', shortcut)
    return () => document.removeEventListener('keydown', shortcut)
  })

  function go(next: View) {
    // Tapping the current tab again scrolls back to the top, as on iOS and Android.
    if (next === view) { window.scrollTo({ top: 0, behavior: scrollBehavior }); return }
    haptic()
    history.replaceState(history.state, '', `#${next}`)
    const apply = () => { setView(next); window.scrollTo(0, 0) }
    const doc = document as TransitionDocument
    if (!reduceMotion && doc.startViewTransition) doc.startViewTransition(() => flushSync(apply))
    else apply()
  }
  function openSearch() { go('markets'); setFocusSearch(n => n + 1) }
  function openAsset(code: string) { haptic(); setDetail(code) }
  function convert(code: string) {
    setConvertRequest(previous => ({ code, to: code === displayCurrency ? (displayCurrency === 'MNT' ? 'USD' : 'MNT') : displayCurrency, nonce: previous.nonce + 1 }))
    afterSheetsClose(() => go('convert'))
    setDetail(null)
  }
  function toggleWatch(code: string) { setWatchlist(watchlist.includes(code) ? watchlist.filter(c => c !== code) : [...watchlist, code]) }
  const title = VIEWS.find(v => v.id === view)!.label

  return <div className="app">
    <a className="skip-link" href="#main">Skip to content</a>

    <aside className="sidebar" aria-label="Screens">
      <div className="brand"><span className="brand-mark"><Icon name="moon" size={18} /></span>{SITE_NAME}</div>
      <nav>{VIEWS.map(item => <button type="button" key={item.id} className={`side-link ${item.id === view ? 'is-active' : ''}`} aria-current={item.id === view ? 'page' : undefined} onClick={() => go(item.id)}><Icon name={item.icon} size={20} />{item.label}</button>)}</nav>
      <button type="button" className="side-link side-settings" onClick={() => setSettingsOpen(true)}><Icon name="settings" size={20} />Settings</button>
    </aside>

    <header className={`topbar ${scrolled ? 'is-scrolled' : ''}`}>
      <span className="topbar-title" aria-hidden={!scrolled}>{title}</span>
      <div className="topbar-actions">
        <button type="button" className="icon-button glass-button" onClick={() => { haptic(); refresh() }} disabled={busy} aria-label="Refresh prices"><Icon name="refresh" size={19} className={busy || refreshing ? 'spinning' : ''} /></button>
        <AssetPicker value={displayCurrency} onChange={code => setDisplayCurrency(normalizeDisplayCurrency(code))} label="Prices shown in" compact />
        <button type="button" className="icon-button glass-button settings-button" onClick={() => setSettingsOpen(true)} aria-label="Settings"><Icon name="settings" size={19} /></button>
      </div>
    </header>

    <div className={`pull-indicator ${pull >= PULL_TRIGGER ? 'is-ready' : ''} ${refreshing ? 'is-refreshing' : ''}`} style={{ opacity: refreshing ? 1 : Math.min(1, pull / PULL_TRIGGER), transform: `translate(-50%, ${refreshing ? 18 : pull * .6}px) rotate(${pull * 3}deg)` }} aria-hidden="true">
      <Icon name="refresh" size={18} />
    </div>

    <main id="main" className={`screen ${pull ? 'is-pulling' : ''}`} style={pull ? { transform: `translateY(${pull}px)` } : undefined}>
      {view === 'today' && <TodayView fx={fx.data} coins={coins} quote={quote} watchlist={watchlist} liveCount={live.status === 'live' ? liveCount : 0} liveStatus={liveLabel} notice={notice} onOpen={openAsset} onBrowse={() => go('markets')} onRetry={refresh} />}
      {view === 'markets' && <MarketsView fx={fx.data} coins={coins} quote={quote} focusSearch={focusSearch} onOpen={openAsset} />}
      {view === 'convert' && <ConvertView fx={fx.data} coins={coins} request={convertRequest} forexStale={forexStale} cryptoStale={cryptoStale} />}
      {view === 'banks' && <BanksView refreshVersion={refreshVersion} onOpen={openAsset} />}
    </main>

    <TabBar view={view} compact={compact} onSelect={go} onSearch={openSearch} />

    <AssetSheet code={detail} onClose={() => setDetail(null)} fx={fx.data} coins={coins} displayCurrency={displayCurrency} refreshVersion={refreshVersion}
      watched={!!detail && watchlist.includes(detail)} onToggleWatch={toggleWatch} onConvert={convert} refreshQuotes={refresh} />
    <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} displayCurrency={displayCurrency} onDisplayCurrency={code => setDisplayCurrency(normalizeDisplayCurrency(code))}
      {...appearance} glass={Number(glass) || 0} onGlass={setGlass} motion={!!motion} onMotion={setMotion} />
  </div>
}
