import { useEffect } from 'react'
import { BANKS, CURRENCIES } from '../config'
import type { BankChannel, BankId, BankSnapshot } from '../types'
import { dateTime, formatPrice, quoteDateLabel } from '../lib/money'
import { useRemoteResource, useStoredState } from '../lib/hooks'
import AssetBadge from './AssetBadge'
import Icon from './Icon'

/**
 * A bank's buy and sell prices, worded from the customer's side:
 * "You sell at" is the bank's buy price (Авах); "You buy at" is its sell price (Зарах).
 */
export default function BanksView({ refreshVersion, onOpen }: { refreshVersion: number; onOpen: (code: string) => void }) {
  const [storedBank, setBank] = useStoredState<BankId>('prototype-crpt:bank', 'golomt')
  const [storedChannel, setChannel] = useStoredState<BankChannel>('prototype-crpt:bank-channel', 'transfer')
  const bankId: BankId = storedBank === 'tdb' ? 'tdb' : 'golomt'
  const channel: BankChannel = storedChannel === 'cash' ? 'cash' : 'transfer'
  const bank = BANKS.find(b => b.id === bankId)!
  const remote = useRemoteResource<BankSnapshot>(`/api/market?resource=bank&bank=${bankId}`, `bank:${bankId}:v1`, 300_000)
  useEffect(() => { if (refreshVersion) remote.reload() }, [refreshVersion, remote.reload])
  const saved = remote.fromCache || !!remote.data?.stale || !!remote.error

  return <>
    <header className="large-title">
      <h1>Banks</h1>
      <p>What a bank pays and charges, in MNT per 1 unit</p>
    </header>

    <div className="list-controls">
      <div className="segmented" role="group" aria-label="Bank">
        {[...BANKS].reverse().map(b => <button type="button" key={b.id} aria-pressed={b.id === bankId} onClick={() => setBank(b.id)}>{b.shortName}</button>)}
      </div>
      <div className="segmented" role="group" aria-label="Payment type">
        <button type="button" aria-pressed={channel === 'transfer'} onClick={() => setChannel('transfer')}>Transfer</button>
        <button type="button" aria-pressed={channel === 'cash'} onClick={() => setChannel('cash')}>Cash</button>
      </div>
    </div>

    <p className={`meta-line ${saved && remote.data ? 'is-warning' : ''}`} role="status">
      {remote.loading && !remote.data ? `Loading ${bank.shortName} prices…`
        : remote.data ? `${saved ? 'Saved prices' : 'Prices'} for ${quoteDateLabel(remote.data.quoteDate)} · checked ${dateTime(remote.data.fetchedAt, false)}`
        : 'No prices yet'}
    </p>
    {remote.error && <div className="notice" role="status"><Icon name="info" size={18} /><p>{remote.data ? `Showing ${bank.shortName}’s last saved prices. ` : ''}{remote.error}</p><button type="button" className="text-button" onClick={remote.reload}>Retry</button></div>}

    <div className="group bank-table">
      <div className="bank-head" aria-hidden="true">
        <span>Currency</span>
        <span>You sell at<small>Bank buys · Авах</small></span>
        <span>You buy at<small>Bank sells · Зарах</small></span>
      </div>
      {CURRENCIES.map(asset => {
        const pair = remote.data?.quotes.find(q => q.code === asset.code)?.[channel]
        return <button type="button" className="bank-row" key={asset.code} onClick={() => onOpen(asset.code)} aria-label={`${asset.name}: you sell at ${formatPrice(pair?.buy)}, you buy at ${formatPrice(pair?.sell)} tögrög. Open chart.`}>
          <span className="bank-currency"><AssetBadge asset={asset} size="s" /><strong>{asset.code}</strong></span>
          <span className="price">{formatPrice(pair?.buy)}</span>
          <span className="price">{formatPrice(pair?.sell)}</span>
        </button>
      })}
    </div>

    <p className="footnote">Prices come from {bank.name}’s own website and can change during the day. Fees may apply. A dash means the bank doesn’t list that price. <a href={bank.url} target="_blank" rel="noreferrer">Open {bank.shortName} rates <Icon name="external" size={13} /></a></p>
  </>
}
