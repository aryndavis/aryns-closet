// The Colors page: every piece laid out at once, to fix its main color and, for a patterned piece, up to three
// pattern colors. Pure, so the rules can be tested directly.
import { colorEdit, normalizeHex } from './itemColor'
import type { Item, ItemPatch } from './types'

/** The most colors a patterned piece keeps. The database allows the same (supabase/schema.sql). */
export const MAX_PATTERN_COLORS = 3

/** Shown in the color picker for a piece the scanner never gave a color. Not saved unless it's changed. */
export const NO_COLOR = '#cccccc'

/** What the Colors page is editing for one piece, before it's saved. */
export interface ColorDraft {
  hex: string
  name: string
  /** Whether the main color was changed, so an untouched one is left alone (see colorEdit). */
  touched: boolean
  patterned: boolean
  patternColors: string[]
}

export function draftFor(item: Item): ColorDraft {
  return { hex: item.colorHex ?? NO_COLOR, name: item.colorName, touched: false, patterned: Boolean(item.patterned), patternColors: item.patternColors ?? [] }
}

/** Adds a pattern color (the main color, to start from), unless the piece already has the most it can keep. */
export function addPatternColor(colors: string[], start: string): string[] {
  return colors.length >= MAX_PATTERN_COLORS ? colors : [...colors, normalizeHex(start) ?? NO_COLOR]
}

/**
 * The edit that saves a draft, or null when nothing changed. Only what changed is sent: an untouched main color stays
 * as the scanner (or an earlier edit) left it. A solid piece keeps no pattern colors. Throws, in words, for colors the
 * database would refuse.
 */
export function colorBoardPatch(item: Item, draft: ColorDraft): ItemPatch | null {
  const color = draft.touched ? colorEdit(item, draft.hex, draft.name) : {}
  const cleaned = draft.patterned ? draft.patternColors.map(normalizeHex) : []
  if (cleaned.some((hex) => !hex)) throw new Error('One of the pattern colors isn’t a color. Pick it again.')
  if (cleaned.length > MAX_PATTERN_COLORS) throw new Error(`A patterned piece keeps up to ${MAX_PATTERN_COLORS} colors.`)
  const patternColors = cleaned as string[]
  const patternChanged = draft.patterned !== Boolean(item.patterned) || patternColors.join() !== (item.patternColors ?? []).join()
  if (Object.keys(color).length === 0 && !patternChanged) return null
  return {
    category: item.category,
    name: item.name,
    notes: item.notes,
    ...color,
    ...(patternChanged ? { patterned: draft.patterned, patternColors } : {}),
  }
}
