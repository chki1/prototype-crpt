import type { Asset } from '../types'
import AssetBadge from './AssetBadge'
import Change from './Change'
import PriceTick from './PriceTick'

type Props = { asset: Asset; price: number | null; unit: string; change?: number | null; live?: boolean; onOpen: () => void }

/** One line of a list: the asset on the left, its price and change on the right. */
export default function AssetRow({ asset, price, unit, change, live, onOpen }: Props) {
  return <li>
    <button type="button" className="row" onClick={onOpen}>
      <AssetBadge asset={asset} />
      <span className="row-main"><strong>{asset.name}</strong><small>{asset.code}{live && <span className="live-dot" title="Live price" />}</small></span>
      <span className="row-end">
        <strong className="price"><PriceTick value={price} whole /><span className="unit">{unit}</span></strong>
        <Change value={change} label="in 24 hours" />
      </span>
    </button>
  </li>
}
