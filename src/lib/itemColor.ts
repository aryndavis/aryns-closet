// Fixing a piece's color by hand, when the scanner got it wrong. Pure, so the rules can be tested directly.
import { colorName } from '../vision/colors'
import type { Item } from './types'

/** The longest color name the database takes. */
export const MAX_COLOR_NAME = 40

/** "#C0392B" or "c0392b" → "#c0392b" (the form the database stores). Null for anything that isn't a 6-digit hex color. */
export function normalizeHex(hex: string): string | null {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i)
  return m ? `#${m[1].toLowerCase()}` : null
}

/** A friendly name for a hex color, like the scanner gives ("navy", "hot pink"). */
export function suggestColorName(hex: string): string {
  const clean = normalizeHex(hex)
  if (!clean) return ''
  const rgb = [1, 3, 5].map((i) => parseInt(clean.slice(i, i + 2), 16)) as [number, number, number]
  return colorName(rgb)
}

/** "a", "a and b", "a, b, and c". */
const listOf = (words: string[]) => (words.length < 3 ? words.join(' and ') : `${words.slice(0, -1).join(', ')}, and ${words[words.length - 1]}`)

/**
 * How the item page describes a piece's pattern: "Patterned: black and silver", just "Patterned" when it has no
 * pattern colors (marked by hand), or null for a solid piece or one that hasn't been checked.
 */
export function describePattern(item: Pick<Item, 'patterned' | 'patternColors'>): string | null {
  if (!item.patterned) return null
  const names = [...new Set((item.patternColors ?? []).map(suggestColorName).filter(Boolean))]
  return names.length ? `Patterned: ${listOf(names)}` : 'Patterned'
}

/**
 * The color part of an item edit: nothing when the color and its name are unchanged (so the saved color is left
 * alone), otherwise the cleaned-up hex and name. A blank name gets the suggested one. Throws for a color that
 * isn't a 6-digit hex.
 */
export function colorEdit(item: Pick<Item, 'colorHex' | 'colorName'>, hex: string, name: string): Partial<Pick<Item, 'colorHex' | 'colorName'>> {
  const colorHex = normalizeHex(hex)
  if (!colorHex) throw new Error('Pick a color first.')
  const colorName = (name.trim() || suggestColorName(colorHex)).slice(0, MAX_COLOR_NAME)
  if (colorHex === item.colorHex && colorName === item.colorName) return {}
  return { colorHex, colorName }
}
