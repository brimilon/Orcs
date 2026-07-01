// Pieza de UI reutilizable: un objeto con su tooltip de efectos.

import type { Item, ItemInstance } from '../game/types'
import { describeEffects } from '../game/items'

export function ItemChip({
  item,
  onClick,
  disabled,
}: {
  item: Item | ItemInstance
  onClick?: () => void
  disabled?: boolean
}) {
  const uses = 'usesLeft' in item && item.usesLeft !== undefined ? ` (${item.usesLeft} usos)` : ''
  const title = `${item.name}${uses}\n${describeEffects(item)}${item.flavor ? `\n"${item.flavor}"` : ''}`
  return (
    <button
      className={`item-chip${onClick && !disabled ? ' clickable' : ''}`}
      title={title}
      onClick={onClick}
      disabled={disabled || !onClick}
    >
      <span className="item-icon">{item.icon}</span>
      <span className="item-name">
        {item.name}
        {uses}
      </span>
    </button>
  )
}
