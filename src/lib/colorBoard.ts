// The Colors page: every piece laid out at once, to fix its main color and, for a patterned piece, up to three
// pattern colors. Pure, so the rules can be tested directly.
import { colorFromName } from './colorWords'
import { colorEdit, normalizeHex, suggestColorName } from './itemColor'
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
  /** Whether `hex` is a real color: the saved one, or one picked here. False while it's the NO_COLOR stand-in. */
  hexChosen: boolean
  /** Whether the name is one Aryn typed (or saved before), which a new color shouldn't replace with a suggestion. */
  nameTyped: boolean
  patterned: boolean
  patternColors: string[]
}

export function draftFor(item: Item): ColorDraft {
  const suggested = item.colorHex ? suggestColorName(item.colorHex) : ''
  return {
    hex: item.colorHex ?? NO_COLOR,
    name: item.colorName,
    touched: false,
    hexChosen: item.colorHex !== null,
    nameTyped: Boolean(item.colorName) && item.colorName !== suggested,
    patterned: Boolean(item.patterned),
    patternColors: item.patternColors ?? [],
  }
}

/** A new main color: from the picker, the photo, or a typed name. A suggested name follows it; a typed one stays. */
export function withMainColor(draft: ColorDraft, hex: string): Partial<ColorDraft> {
  return { hex, touched: true, hexChosen: true, ...(draft.nameTyped ? {} : { name: suggestColorName(hex) }) }
}

/** A typed name. Clearing it hands naming back to the suggestions. */
export function withName(name: string): Partial<ColorDraft> {
  return { name, touched: true, nameTyped: name.trim() !== '' }
}

/** Adds a pattern color (the main color, to start from), unless the piece already has the most it can keep. */
export function addPatternColor(colors: string[], start: string): string[] {
  return colors.length >= MAX_PATTERN_COLORS ? colors : [...colors, normalizeHex(start) ?? NO_COLOR]
}

/**
 * The main color part of a changed draft. A piece that never had a color has only the gray stand-in to show, which
 * isn't saved: a name alone gives it the color that name means ("red"), and a name that isn't a color needs a color
 * picked too.
 */
function mainColorEdit(item: Item, draft: ColorDraft) {
  if (draft.hexChosen) return colorEdit(item, draft.hex, draft.name)
  if (!draft.name.trim()) return {}
  const named = colorFromName(draft.name)
  if (!named) throw new Error('Pick a color for it too, with the swatch or the photo.')
  return colorEdit(item, named, draft.name)
}

/**
 * The edit that saves a draft, or null when nothing changed. Only what changed is sent: an untouched main color stays
 * as the scanner (or an earlier edit) left it. A solid piece keeps no pattern colors. Throws, in words, for colors the
 * database would refuse.
 */
export function colorBoardPatch(item: Item, draft: ColorDraft): ItemPatch | null {
  const color = draft.touched ? mainColorEdit(item, draft) : {}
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
