// Checking the older pieces for patterns: which ones need it, what order to show them in, and what gets saved.
// Pure, so the rules can be tested directly.
import type { Item, ItemPatch } from './types'

/** What checking a piece's cutout found. `patterned` is null when there was no cutout to read, or it didn't load. */
export interface PatternResult {
  id: string
  patterned: boolean | null
  colors: string[]
}

/** Pieces nobody has marked patterned or solid yet, usually the ones added before the scanner looked for patterns. */
export const uncheckedPieces = (items: Item[]) => items.filter((i) => i.patterned == null)

/** Patterned finds first, then the pieces to call by hand, then the solid ones. Each group keeps its order. */
export function reviewOrder(results: PatternResult[]): PatternResult[] {
  const rank = (r: PatternResult) => (r.patterned === null ? 1 : r.patterned ? 0 : 2)
  return [...results].sort((a, b) => rank(a) - rank(b))
}

/** The edit that saves an approved result. Everything else about the piece stays as it is. */
export function patternPatch(item: Item, patterned: boolean, colors: string[]): ItemPatch {
  return { category: item.category, name: item.name, notes: item.notes, patterned, patternColors: patterned ? colors : [] }
}
