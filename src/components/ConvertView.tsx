import { useEffect, useRef, useState } from 'react'
import { CONVERTER_ASSETS } from '../config'
import { convertAmount, formatNumber, quoteDateLabel, rateLabel, type DisplayCurrency } from '../lib/money'
import { haptic } from '../lib/haptics'
import type { Coin, RateSnapshot } from '../types'
import AssetPicker from './AssetPicker'
import Icon from './Icon'

type Props = { fx: RateSnapshot | null; coins: Coin[]; request: { code: string; to: DisplayCurrency; nonce: number }; forexStale: boolean; cryptoStale: boolean }

export default function ConvertView({ fx, coins, request, forexStale, cryptoStale }: Props) {
  const [amount, setAmount] = useState('1')
  const [from, setFrom] = useState(request.code)
  const [to, setTo] = useState<string>(request.to)
  const [copied, setCopied] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { if (request.nonce) { setFrom(request.code); setTo(request.to); setAmount('1') } }, [request])
  useEffect(() => { setCopied('') }, [amount, from, to])

  const valid = /^\d*\.?\d+$|^\d+\.$/.test(amount.trim()) && Number.isFinite(Number(amount)) && Number(amount) >= 0
  const result = valid ? convertAmount(Number(amount), from, to, fx, coins) : null
  const unit = convertAmount(1, from, to, fx, coins)
  const target = CONVERTER_ASSETS.find(a => a.code === to)!
  const source = CONVERTER_ASSETS.find(a => a.code === from)!
  const usesCrypto = source.type === 'crypto' || target.type === 'crypto'
  const usesFx = [source, target].some(a => a.type === 'currency' && a.code !== 'USD')
  const stale = from !== to && ((usesFx && forexStale) || (usesCrypto && cryptoStale))
  const decimals = target.type === 'crypto' ? 8 : 2

  function swap() { haptic(); setFrom(to); setTo(from) }
  async function copy() {
    if (result == null) return
    try { await navigator.clipboard.writeText(`${result.toFixed(decimals)} ${to}`); setCopied('Copied') }
    catch { setCopied('Copy failed. Select the number to copy it.') }
  }

  return <>
    <header className="large-title">
      <h1>Convert</h1>
      <p>Any currency or coin, using today’s rates</p>
    </header>

    <div className="converter-card">
      <div className="convert-side">
        <label htmlFor="amount">You have</label>
        <div className="convert-line">
          <input ref={input} id="amount" className={`amount-input ${amount && !valid ? 'is-invalid' : ''}`} value={amount} onChange={event => setAmount(event.target.value)}
            inputMode="decimal" autoComplete="off" spellCheck={false} aria-describedby="convert-help" aria-invalid={!!amount && !valid} onFocus={event => event.target.select()} />
          <AssetPicker label="Convert from" value={from} onChange={setFrom} />
        </div>
      </div>
      <button type="button" className="swap-button" onClick={swap} aria-label={`Swap: convert ${to} to ${from}`}><Icon name="swapVertical" size={20} /></button>
      <div className="convert-side">
        <span className="side-label">You get about</span>
        <div className="convert-line">
          <output className="amount-output" htmlFor="amount" aria-live="polite">{formatNumber(result, decimals)}</output>
          <AssetPicker label="Convert to" value={to} onChange={setTo} />
        </div>
      </div>
    </div>

    <div className="chips" role="group" aria-label="Quick amounts">
      {['1', '10', '100', '1000'].map(n => <button type="button" key={n} className="chip" aria-pressed={amount === n} onClick={() => setAmount(n)}>{Number(n).toLocaleString('en-US')}</button>)}
    </div>

    <p className="rate-line">{unit != null ? `1 ${from} = ${formatNumber(unit, decimals)} ${to}` : 'Waiting for an exchange rate'}</p>
    <p id="convert-help" className={`footnote ${amount && !valid ? 'is-warning' : ''}`}>
      {amount && !valid ? 'Enter a number such as 250 or 12.5.'
        : stale ? 'Using saved rates. Pull down on Today, or tap refresh, to update.'
        : `An estimate from the ${rateLabel(fx).toLowerCase()} rate (${quoteDateLabel(fx?.quoteDate)}) and live crypto prices. A bank’s buy and sell prices differ; see Banks.`}
    </p>

    <button type="button" className="button-filled" onClick={copy} disabled={result == null}>
      <Icon name={copied === 'Copied' ? 'check' : 'copy'} size={18} />{copied === 'Copied' ? 'Copied' : 'Copy result'}
    </button>
    <p className="copy-status" role="status">{copied && copied !== 'Copied' ? copied : ''}</p>
  </>
}
