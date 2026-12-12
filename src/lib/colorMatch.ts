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

/** What the page calls a finished look: its palette, or 'neutrals' when nothing in it is colorful. */
export type LookColors = Palette | 'neutrals'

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
export function lookColors(colors: (string | null)[], palette: Palette): LookColors {
  const colorful = colors.filter((hex) => !isNeutral(hex)).length
  return colorful === 0 ? 'neutrals' : colorful === 1 ? 'pop' : palette
}
