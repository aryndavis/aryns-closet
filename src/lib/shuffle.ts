import { lookColors, paletteFit, pickPalette, theoryChoices, type LookColors } from './colorMatch'
import type { Category, Item } from './types'

export type Slot = 'jacket' | 'top' | 'bottom' | 'dress' | 'shoes' | 'accessory'
export type Look = Partial<Record<Slot, Item>>
export type Shape = 'separates' | 'dress'
/** 'match' leans toward pieces whose colors go with the rest of the look; 'surprise' is pure chance. */
export type Mode = 'match' | 'surprise'

export const SLOT_ORDER: Record<Shape, Slot[]> = {
  separates: ['jacket', 'top', 'bottom', 'shoes', 'accessory'],
  dress: ['jacket', 'dress', 'shoes', 'accessory'],
}

/** Slots you can switch off; the others are always part of an outfit. */
export const OPTIONAL_SLOTS: Slot[] = ['jacket', 'accessory']

/**
 * The pieces a slot can draw from, each with its chance weight. Pure chance gives every piece the same weight and
 * never repeats last time's piece. When matching, a piece's weight is its color fit, with a small floor so even a
 * likely clash can still come up now and then, and last time's piece only drops to 30%, so a slot with two pieces
 * doesn't just alternate between them whatever they go with.
 */
export function pickWeights(list: Item[], avoid?: Item, weight?: (x: Item) => number): { pool: Item[]; weights: number[] } {
  // By id, so last time's piece is still recognized after the closet reloads.
  const isAvoided = (x: Item) => list.length > 1 && x.id === avoid?.id
  const pool = weight ? list : list.filter((x) => !isAvoided(x))
  const weights = pool.map((x) => (weight ? Math.max(weight(x), 0.01) * (isAvoided(x) ? 0.3 : 1) : 1))
  return { pool, weights }
}

const pick = (list: Item[], avoid?: Item, weight?: (x: Item) => number) => {
  const { pool, weights } = pickWeights(list, avoid, weight)
  let roll = Math.random() * weights.reduce((sum, w) => sum + w, 0)
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i]
    if (roll < 0) return pool[i]
  }
  return pool[pool.length - 1]
}

/**
 * A random outfit from the closet: top + bottom (or a dress), shoes, and optionally a jacket and an accessory.
 * Locked slots keep their item; others get a different item than last time when there's a choice. In 'match'
 * mode, the shuffle picks a color-theory palette (steered by the kept pieces), then fills the other slots with a
 * lean toward colors that fit it. The palette the finished look shows comes back too, so the page can name it.
 */
export function shuffleLook(
  items: Item[],
  shape: Shape,
  enabled: Set<Slot>,
  locked: Look,
  previous: Look,
  mode: Mode = 'surprise',
): { look: Look; palette: LookColors | null } {
  const byCategory = (category: Category) => items.filter((i) => i.category === category)
  const slots = SLOT_ORDER[shape].filter((slot) => !OPTIONAL_SLOTS.includes(slot) || enabled.has(slot))
  const look: Look = {}
  for (const slot of slots) if (locked[slot]) look[slot] = locked[slot]
  const palette = mode === 'match' ? pickPalette(Object.values(look).map((item) => item!.colorHex)) : null
  // The main pieces first, so shoes and accessories follow the outfit rather than the other way round.
  const fillOrder = (['dress', 'top', 'bottom', 'jacket', 'shoes', 'accessory'] as Slot[]).filter((slot) => slots.includes(slot) && !look[slot])
  for (const slot of fillOrder) {
    const options = byCategory(slot)
    if (!options.length) continue
    const chosen = Object.values(look).map((item) => item!.colorHex)
    // Squared, so a good fit clearly beats a miss (0.85 → 0.72, 0.15 → 0.02).
    look[slot] = pick(options, previous[slot], palette ? (item) => paletteFit(item.colorHex, palette, chosen) ** 2 : undefined)
  }
  // Same slot order as before, for anything that lists the look.
  const ordered = Object.fromEntries(slots.filter((slot) => look[slot]).map((slot) => [slot, look[slot]])) as Look
  return { look: ordered, palette: palette && lookColors(Object.values(ordered).map((item) => item!.colorHex), palette) }
}

/**
 * Like shuffleLook in 'match' mode, but the look follows the chosen color theory exactly (see followsTheory). Kept
 * pieces stay, and last time's pieces are less likely. Returns null when nothing in the closet fits the theory, so the
 * page can say so rather than quietly showing a different one.
 */
export function theoryLook(items: Item[], shape: Shape, enabled: Set<Slot>, locked: Look, previous: Look, theory: LookColors): { look: Look; palette: LookColors } | null {
  const slots = SLOT_ORDER[shape].filter((slot) => (!OPTIONAL_SLOTS.includes(slot) || enabled.has(slot)) && (locked[slot] || items.some((i) => i.category === slot)))
  const options = slots.map((slot) => (locked[slot] ? [locked[slot]] : items.filter((i) => i.category === slot)))
  const allowed = theoryChoices(
    options.map((list) => list.map((item) => item.colorHex)),
    theory,
  )
  if (!allowed) return null
  const look = Object.fromEntries(slots.map((slot, i) => [slot, pick(allowed[i].map((index) => options[i][index]), previous[slot], () => 1)])) as Look
  return { look, palette: theory }
}

/**
 * One spin of the roulette, as the page shows it. With 'any' (or in Surprise me) it's shuffleLook. With a chosen theory
 * it's theoryLook, and when nothing fits, the cards clear: the look keeps only the kept pieces (so they can still be let
 * go), there's no palette, and `noMatch` names the theory so the page can say so.
 */
export function spinRoulette(
  items: Item[],
  shape: Shape,
  enabled: Set<Slot>,
  locked: Look,
  previous: Look,
  mode: Mode,
  theory: LookColors | 'any',
): { look: Look; palette: LookColors | null; noMatch: LookColors | null } {
  if (mode === 'surprise' || theory === 'any') return { ...shuffleLook(items, shape, enabled, locked, previous, mode), noMatch: null }
  const result = theoryLook(items, shape, enabled, locked, previous, theory)
  if (result) return { ...result, noMatch: null }
  const kept = Object.fromEntries(SLOT_ORDER[shape].filter((slot) => locked[slot] && (!OPTIONAL_SLOTS.includes(slot) || enabled.has(slot))).map((slot) => [slot, locked[slot]])) as Look
  return { look: kept, palette: null, noMatch: theory }
}

/** Just the outfit from shuffleLook. */
export const randomLook = (...args: Parameters<typeof shuffleLook>): Look => shuffleLook(...args).look

/** Which required slots have nothing in the closet yet. */
export function missingSlots(items: Item[], shape: Shape): Slot[] {
  return SLOT_ORDER[shape].filter((slot) => !OPTIONAL_SLOTS.includes(slot) && !items.some((i) => i.category === slot))
}
