import { CATEGORY_LABELS, type Item } from '../../lib/types'
import { tilt } from './seeded'

/** A clothing cutout (or a color swatch until there is one). Pass `decorative` when the item's name is already written next to it, so screen readers don't hear it twice. */
export function Sticker({
  item,
  src,
  size = 'md',
  decorative = false,
}: {
  item: Pick<Item, 'name' | 'category' | 'colorHex' | 'id'>
  src?: string
  size?: 'sm' | 'md' | 'lg'
  decorative?: boolean
}) {
  const label = item.name || CATEGORY_LABELS[item.category]
  return (
    <span className={`sticker sticker-${size}`} style={tilt(item.id, 10)}>
      {src ? (
        <img src={src} alt={decorative ? '' : label} loading="lazy" />
      ) : (
        <span className="sticker-swatch" style={{ background: item.colorHex ?? '#f5b5d8' }} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })} />
      )}
    </span>
  )
}
