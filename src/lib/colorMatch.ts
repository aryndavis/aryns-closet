// Color theory for outfit roulette. Each shuffle picks a palette (a color scheme from the color wheel), then leans
// each piece toward colors that fit it, around the first colorful piece in the look (a kept piece if there is one).
// Bolder palettes like triadic, square and the occasional clash on purpose come up too, so a look can be
// unconventional and still be intentional. Scores only weight the random pick, so every shuffle is different.

type Hsl = { h: number; s: number; l: number; chroma: number }

/** "#c0392b" → hue in degrees (0–360), saturation and lightness (0–1), and chroma. Null for anything that isn't a hex color. */
export function hexToHsl(hex: string | null): Hsl | null {
  const m = hex?.trim().match(/^#?([0-9a-f]{6})$/i)
  if (!m) return null
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l, chroma: 0 }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  // Chroma: how colorful it looks. Unlike saturation, a pale cream or a dark navy scores low.
  return { h: (h * 60 + 360) % 360, s, l, chroma: d }
}

/**
 * Neutrals go with anything: no saved color, black, white, grays, and muted or very dark or light shades. Cream,
 * beige, tan, camel and khaki count, and so does denim (a dusty mid-to-dark blue), since they're worn like neutrals.
 */
export function isNeutral(hex: string | null): boolean {
  const c = hexToHsl(hex)
  if (!c) return true
  if (c.chroma < 0.2 || c.l < 0.14 || c.l > 0.9) return true
  if (c.h >= 20 && c.h <= 50 && c.chroma < 0.4 && c.l > 0.3) return true // cream to camel
  return c.h >= 195 && c.h <= 235 && c.s < 0.5 && c.l < 0.55 // denim
}

/** Degrees between two hues around the wheel (0–180). */
export const hueGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360
  return Math.min(d, 360 - d)
}

export const PALETTES = ['tonal', 'analogous', 'complementary', 'split', 'triadic', 'square', 'pop', 'clash'] as const
export type Palette = (typeof PALETTES)[number]

/**
 * What the page calls a finished look: its palette, 'neutrals' when nothing in it is colorful, or 'pattern' when it's
 * built around a patterned piece.
 */
export type LookColors = Palette | 'neutrals' | 'pattern'
/** The theories that are about where colors sit on the wheel (everything but 'pattern'). */
type WheelTheory = Exclude<LookColors, 'pattern'>

export const PALETTE_INFO: Record<LookColors, { name: string; about: string }> = {
  neutrals: { name: 'All neutrals', about: 'no color needed' },
  tonal: { name: 'Tonal', about: 'one color, light and dark' },
  analogous: { name: 'Analogous', about: 'neighbors on the color wheel' },
  complementary: { name: 'Complementary', about: 'opposites on the color wheel' },
  split: { name: 'Split complementary', about: 'one color and the two beside its opposite' },
  triadic: { name: 'Triadic', about: 'three colors evenly spaced around the wheel' },
  square: { name: 'Square', about: 'four colors evenly spaced around the wheel' },
  pop: { name: 'Neutrals + a pop', about: 'neutrals with one bright piece' },
  clash: { name: 'Clash on purpose', about: 'colors that aren’t supposed to work, and do' },
  pattern: { name: 'Pattern match', about: 'one patterned piece with neutrals or its own colors' },
}

/**
 * A piece's colors, as color theory sees them. A patterned piece has `pattern`: its main colors (possibly none, when
 * it was marked patterned by hand). A plain hex string (or null) is a solid piece.
 */
export interface Swatch {
  hex: string | null
  pattern?: string[] | null
}
type AnySwatch = string | null | Swatch
const toSwatch = (c: AnySwatch): Swatch => (c !== null && typeof c === 'object' ? c : { hex: c })
/** Whether a swatch is a patterned piece. */
export const isPatterned = (c: AnySwatch) => Array.isArray(toSwatch(c).pattern)

/**
 * Whether a solid color goes with a patterned piece: neutrals always do, and a color does when its hue matches one
 * of the pattern's colorful colors (within 20°). A pattern of only neutrals (black and white stripes) goes with
 * neutrals only.
 */
export function echoesPattern(hex: string | null, pattern: string[]): boolean {
  if (isNeutral(hex)) return true
  const hue = hexToHsl(hex)!.h
  return pattern.some((color) => !isNeutral(color) && hueGap(hue, hexToHsl(color)!.h) <= 20)
}

// Where a palette's colors sit, in degrees from the first colorful piece.
const OFFSETS: Record<Palette, number[]> = {
  tonal: [0],
  analogous: [0, 30, -30],
  complementary: [0, 180],
  split: [0, 150, 210],
  triadic: [0, 120, 240],
  square: [0, 90, 180, 270],
  pop: [0],
  clash: [0, 55, -55],
}

// How often each palette comes up. The classics most, the bold ones now and then.
const PALETTE_WEIGHT: Record<Palette, number> = { tonal: 1, analogous: 1.2, complementary: 1, split: 1, triadic: 0.8, square: 0.5, pop: 1, clash: 0.45 }

/** The look's anchor: the hue of its first colorful piece, or null while everything is neutral. */
export function anchorHue(colors: (string | null)[]): number | null {
  const first = colors.find((hex) => !isNeutral(hex))
  return first === undefined ? null : hexToHsl(first)!.h
}

/**
 * How well a color fits a palette (0 to 1), given the colors already in the look. Neutrals fit every palette
 * (and suit "neutrals + a pop" best). Until something colorful is in the look, any color can set the anchor.
 */
export function paletteFit(hex: string | null, palette: Palette, chosen: (string | null)[]): number {
  if (isNeutral(hex)) return palette === 'pop' ? 1 : 0.7
  const anchor = anchorHue(chosen)
  if (anchor === null) return 1
  if (palette === 'pop') return 0.05 // the pop is already there
  const hue = hexToHsl(hex)!.h
  const gap = Math.min(...OFFSETS[palette].map((offset) => hueGap(hue, anchor + offset)))
  return Math.max(Math.exp(-((gap / 22) ** 2)), 0.01)
}

/**
 * Picks a palette for this shuffle. Kept pieces steer it: a palette their colors already fit is more likely (a red
 * top kept with a teal skirt leans complementary, not tonal).
 */
export function pickPalette(kept: (string | null)[], random = Math.random): Palette {
  const weights = PALETTES.map((palette) => {
    let fit = 1
    for (let i = 0; i < kept.length; i++) fit *= paletteFit(kept[i], palette, kept.slice(0, i))
    return PALETTE_WEIGHT[palette] * fit
  })
  let roll = random() * weights.reduce((sum, w) => sum + w, 0)
  for (let i = 0; i < PALETTES.length; i++) {
    roll -= weights[i]
    if (roll < 0) return PALETTES[i]
  }
  return PALETTES[PALETTES.length - 1]
}

/**
 * Names the palette a finished look actually shows. With no colorful pieces it's all neutrals, and with just one it's
 * neutrals + a pop, whatever palette the shuffle aimed for (the closet may not have had a second color that fit).
 */
export function lookColors(colors: AnySwatch[], palette: Palette): LookColors {
  if (colors.some(isPatterned)) return 'pattern'
  const colorful = colors.filter((c) => !isNeutral(toSwatch(c).hex)).length
  return colorful === 0 ? 'neutrals' : colorful === 1 ? 'pop' : palette
}

/** A color theory you can choose on the page, or 'any' to let each shuffle pick a palette like before. */
export type Theory = LookColors | 'any'

/** The choices, in the order the page lists them. */
export const THEORIES: Theory[] = ['any', 'tonal', 'analogous', 'complementary', 'split', 'triadic', 'square', 'pop', 'neutrals', 'pattern', 'clash']

// How far (in degrees) a color can sit from one of its palette's spots and still count as on it. Real clothes almost
// never land exactly on a spot. Palettes whose spots are far apart get more room; for the close ones (analogous spots
// are 30° apart), more room would blur one palette into the next.
const CLOSE_TOLERANCE = 20
const WIDE_TOLERANCE = 25
const WIDE_PALETTES: WheelTheory[] = ['complementary', 'split', 'triadic', 'square']
const toleranceOf = (theory: WheelTheory) => (WIDE_PALETTES.includes(theory) ? WIDE_TOLERANCE : CLOSE_TOLERANCE)

// What a look needs to follow a theory exactly: its colorful pieces all sit on the palette's spots, they cover at
// least `spots` of them (the anchor's spot always among them), and there are between `min` and `max` of them.
const RULES: Record<WheelTheory, { offsets: number[]; spots: number; min: number; max: number }> = {
  neutrals: { offsets: [], spots: 0, min: 0, max: 0 },
  pop: { offsets: [0], spots: 1, min: 1, max: 1 },
  tonal: { offsets: [0], spots: 1, min: 2, max: Infinity },
  analogous: { offsets: OFFSETS.analogous, spots: 2, min: 2, max: Infinity },
  complementary: { offsets: OFFSETS.complementary, spots: 2, min: 2, max: Infinity },
  split: { offsets: OFFSETS.split, spots: 3, min: 3, max: Infinity },
  triadic: { offsets: OFFSETS.triadic, spots: 3, min: 3, max: Infinity },
  square: { offsets: OFFSETS.square, spots: 4, min: 4, max: Infinity },
  clash: { offsets: OFFSETS.clash, spots: 2, min: 2, max: Infinity },
}

/** Which of the theory's spots a hue sits on (the nearest one), measured from the anchor, or -1 if it's on none of them. */
function spotOf(hue: number, anchor: number, theory: WheelTheory): number {
  const tolerance = toleranceOf(theory)
  let best = -1
  let bestGap = Infinity
  RULES[theory].offsets.forEach((offset, i) => {
    const gap = hueGap(hue, anchor + offset)
    if (gap <= tolerance && gap < bestGap) [best, bestGap] = [i, gap]
  })
  return best
}

/** Whether a look's spots (one per colorful piece, from spotOf) meet the theory's rule. */
function meetsRule(spots: number[], theory: WheelTheory): boolean {
  const rule = RULES[theory]
  const covered = new Set(spots)
  return spots.length >= rule.min && spots.length <= rule.max && !covered.has(-1) && (rule.max === 0 || covered.has(0)) && covered.size >= rule.spots
}

/**
 * Whether a finished look follows a color theory exactly, not just loosely. Neutrals (including pieces with no saved
 * color) never count against it. Its colorful pieces all have to sit on the palette's spots, anchored on one of them:
 * complementary needs both sides of the wheel, triadic all three spots, and so on. Patterned pieces are their own
 * case: 'pattern' needs exactly one, with every other piece neutral or one of its colors, and the other theories
 * leave them out. 'any' accepts every look.
 */
export function followsTheory(colors: AnySwatch[], theory: Theory): boolean {
  if (theory === 'any') return true
  const swatches = colors.map(toSwatch)
  const patterned = swatches.filter((c) => Array.isArray(c.pattern))
  if (theory === 'pattern') return patterned.length === 1 && swatches.every((c) => c === patterned[0] || (!Array.isArray(c.pattern) && echoesPattern(c.hex, patterned[0].pattern!)))
  if (patterned.length) return false
  const hues = swatches.filter((c) => !isNeutral(c.hex)).map((c) => hexToHsl(c.hex)!.h)
  if (!hues.length) return meetsRule([], theory)
  return hues.some((anchor) => meetsRule(hues.map((hue) => spotOf(hue, anchor, theory)), theory))
}

const NEUTRAL = -2

/**
 * Finds a way to fill a look so it follows a color theory exactly. Each slot lists the colors of the pieces it could
 * hold (a kept piece is a slot with one choice). Returns, for each slot, the indexes of the pieces it may use, picked
 * at random from every way the theory can be met, or null when nothing in the closet makes it work. Any one allowed
 * piece per slot gives a look that passes followsTheory.
 */
export function theoryChoices(slots: AnySwatch[][], theory: LookColors, random = Math.random): number[][] | null {
  if (theory === 'pattern') return patternChoices(slots, random)
  // The wheel theories leave patterned pieces out.
  const solid = slots.map((options) => options.flatMap((option, i) => (isPatterned(option) ? [] : [i])))
  const allowed = wheelChoices(
    solid.map((indexes, slot) => indexes.map((i) => toSwatch(slots[slot][i]).hex)),
    theory,
    random,
  )
  return allowed && allowed.map((indexes, slot) => indexes.map((i) => solid[slot][i]))
}

/**
 * 'pattern': one patterned piece, and in every other slot a solid piece that's neutral or one of its colors. Tries
 * each patterned piece in turn, and picks one of the ways that work at random.
 */
function patternChoices(slots: AnySwatch[][], random: () => number): number[][] | null {
  const ways: number[][][] = []
  slots.forEach((options, slot) =>
    options.forEach((option, index) => {
      const pattern = toSwatch(option).pattern
      if (!Array.isArray(pattern)) return
      const allowed = slots.map((others, other) =>
        other === slot ? [index] : others.flatMap((piece, i) => (!isPatterned(piece) && echoesPattern(toSwatch(piece).hex, pattern) ? [i] : [])),
      )
      if (allowed.every((indexes) => indexes.length)) ways.push(allowed)
    }),
  )
  if (!ways.length) return null
  return ways[Math.min(Math.floor(random() * ways.length), ways.length - 1)]
}

/** theoryChoices for the wheel theories, on solid colors only. */
function wheelChoices(slots: (string | null)[][], theory: WheelTheory, random: () => number): number[][] | null {
  if (!slots.length || slots.some((options) => !options.length)) return null
  const hues = slots.map((options) => options.map((hex) => (isNeutral(hex) ? null : hexToHsl(hex)!.h)))
  const ways: number[][][] = []

  // Sorts each slot's pieces into groups: neutral, or the palette spot they sit on. Pieces on no spot are left out.
  // With an anchor, that piece is pinned into its slot, so the anchor is really in the look.
  const groupSlots = (anchor: { hue: number; slot: number; index: number } | null) =>
    hues.map((options, slot) => {
      const groups = new Map<number, number[]>()
      options.forEach((hue, i) => {
        if (anchor?.slot === slot && anchor.index !== i) return
        const group = hue === null ? NEUTRAL : anchor ? spotOf(hue, anchor.hue, theory) : -1
        if (group !== -1) groups.set(group, [...(groups.get(group) ?? []), i])
      })
      return groups
    })

  // Tries every combination of groups across the slots, and keeps the ones that meet the rule.
  const collect = (groups: Map<number, number[]>[]) => {
    const walk = (slot: number, picked: number[]) => {
      if (slot === groups.length) {
        if (meetsRule(picked.filter((group) => group !== NEUTRAL), theory)) ways.push(picked.map((group, i) => groups[i].get(group)!))
        return
      }
      for (const group of groups[slot].keys()) walk(slot + 1, [...picked, group])
    }
    walk(0, [])
  }

  if (RULES[theory].max === 0) collect(groupSlots(null))
  else {
    hues.forEach((options, slot) =>
      options.forEach((hue, index) => {
        if (hue !== null) collect(groupSlots({ hue, slot, index }))
      }),
    )
  }

  if (!ways.length) return null
  return ways[Math.min(Math.floor(random() * ways.length), ways.length - 1)]
}
