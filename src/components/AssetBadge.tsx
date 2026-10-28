import type { Asset } from '../types'

/** The round symbol mark for a currency or coin. */
export default function AssetBadge({ asset, size = 'm' }: { asset: Asset; size?: 'xs' | 's' | 'm' | 'l' }) {
  return <span className={`badge badge-${size} badge-${asset.type} ${asset.symbol.length > 2 ? 'badge-wide' : ''}`} aria-hidden="true">{asset.symbol}</span>
}
