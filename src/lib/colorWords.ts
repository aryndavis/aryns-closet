// Turns a typed color name ("butter yellow", "dusty rose", "light sage") into a color, so a piece's color can start
// from its name and be fine-tuned from there. Pure, so it can be tested directly.
import { normalizeHex } from './itemColor'

/**
 * Colors by name. The scanner's own names come first, with the same values it names colors by, so a color set from
 * "navy" is named "navy" again. The rest are the names clothes are sold under.
 */
const COLORS: Record<string, string> = {
  // The scanner's names (src/vision/colors.ts).
  black: '#141416',
  charcoal: '#3c3e42',
  gray: '#808082',
  silver: '#c0c0c4',
  white: '#f5f5f2',
  cream: '#f0e4c8',
  beige: '#d7c3a0',
  tan: '#be9669',
  'dark brown': '#483220',
  brown: '#6e4628',
  burgundy: '#6e192d',
  red: '#c81e28',
  coral: '#f57864',
  orange: '#eb7d1e',
  mustard: '#cda528',
  yellow: '#f5d73c',
  olive: '#6e7332',
  sage: '#a0b48c',
  green: '#328c46',
  teal: '#1e8282',
  'light blue': '#a0c3e1',
  slate: '#505f66',
  denim: '#506e96',
  blue: '#2850be',
  navy: '#19234b',
  lavender: '#c3afe1',
  purple: '#6e3296',
  pink: '#f5aac8',
  'hot pink': '#eb3c96',
  // Neutrals.
  ivory: '#fbf8ec',
  'off white': '#f4f1e8',
  bone: '#e3dac9',
  ecru: '#e2d8bf',
  oatmeal: '#d9cbb0',
  stone: '#aaa496',
  khaki: '#c3b091',
  camel: '#c19a6b',
  taupe: '#8b7d6b',
  mocha: '#8a6a55',
  chocolate: '#5c3a21',
  espresso: '#3b2a20',
  'heather gray': '#a8a8ac',
  // Reds, oranges, and yellows.
  cherry: '#b8182f',
  wine: '#722f37',
  maroon: '#7b1e2b',
  rust: '#b7472a',
  brick: '#a3402e',
  terracotta: '#c8643b',
  'burnt orange': '#c85a1a',
  tangerine: '#f28c28',
  apricot: '#f5b78b',
  peach: '#f8c8a0',
  salmon: '#f4a08c',
  marigold: '#f0a830',
  gold: '#d4af37',
  lemon: '#f7e463',
  'butter yellow': '#f6e39b',
  // Pinks and purples.
  blush: '#f4c9c4',
  'baby pink': '#f8c8dc',
  bubblegum: '#f7a1c4',
  rose: '#e8a0b0',
  'dusty rose': '#c99a9e',
  mauve: '#b784a7',
  fuchsia: '#e0218a',
  magenta: '#d0208f',
  lilac: '#c8a2c8',
  orchid: '#da70d6',
  periwinkle: '#a8b4e8',
  violet: '#8f5bd0',
  grape: '#6c3a8c',
  plum: '#6e2f5c',
  eggplant: '#4b2142',
  // Blues.
  'baby blue': '#b8d8f0',
  'powder blue': '#b0d0e8',
  'sky blue': '#8cc8ec',
  cornflower: '#6495ed',
  cerulean: '#2a7fc0',
  'royal blue': '#2a52be',
  cobalt: '#1f4fbf',
  indigo: '#3b2f7f',
  turquoise: '#40c8c0',
  aqua: '#7fdcd8',
  // Greens.
  mint: '#b6e8cc',
  seafoam: '#9fe2bf',
  pistachio: '#b8d89a',
  lime: '#a8d830',
  chartreuse: '#c8e040',
  'kelly green': '#2fa043',
  jade: '#3ca078',
  emerald: '#1f8f5a',
  moss: '#7a8a4a',
  'forest green': '#2a5a36',
  'hunter green': '#355e3b',
  // Metallics.
  'rose gold': '#d8a090',
  bronze: '#a8783a',
  copper: '#b8733a',
}

/** Other spellings and longer names for the colors above. */
const ALIASES: Record<string, string> = {
  grey: 'gray',
  'heather grey': 'heather gray',
  offwhite: 'off white',
  'navy blue': 'navy',
  'olive green': 'olive',
  'sage green': 'sage',
  'mint green': 'mint',
  'lime green': 'lime',
  'emerald green': 'emerald',
  'cobalt blue': 'cobalt',
  butter: 'butter yellow',
  'mustard yellow': 'mustard',
  'lemon yellow': 'lemon',
  'blush pink': 'blush',
  'bubblegum pink': 'bubblegum',
  'neon pink': 'hot pink',
  'light pink': 'baby pink',
  'denim blue': 'denim',
}

type Hsl = [number, number, number]

/** How each word in front of a color changes it: lighter, darker, brighter, or grayer. */
const MODIFIERS: Record<string, (c: Hsl) => Hsl> = {
  light: ([h, s, l]) => [h, s, l + (1 - l) * 0.4],
  pale: ([h, s, l]) => [h, s * 0.8, l + (1 - l) * 0.55],
  pastel: ([h, s, l]) => [h, Math.min(s, 0.75), l + (1 - l) * 0.5],
  soft: ([h, s, l]) => [h, s * 0.8, l + (1 - l) * 0.3],
  baby: ([h, s, l]) => [h, s * 0.85, l + (1 - l) * 0.5],
  dark: ([h, s, l]) => [h, s, l * 0.65],
  deep: ([h, s, l]) => [h, Math.min(1, s * 1.1), l * 0.65],
  bright: ([h, s, l]) => [h, Math.min(1, s * 1.3 + 0.1), l],
  neon: ([h, , l]) => [h, 1, Math.min(Math.max(l, 0.5), 0.6)],
  dusty: ([h, s, l]) => [h, s * 0.5, l],
  muted: ([h, s, l]) => [h, s * 0.55, l],
}

function toHsl(hex: string): Hsl {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h / 6, s, l]
}

function toHex([h, s, l]: Hsl): string {
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  ;[s, l] = [clamp(s), clamp(l)]
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const channel = (t: number) => {
    t = (t + 1) % 1
    const v = t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p
    return Math.round(v * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(h + 1 / 3)}${channel(h)}${channel(h - 1 / 3)}`
}

/** Every color name this knows, for suggestions while typing. */
export const COLOR_NAMES = Object.keys(COLORS).sort()

const lookup = (words: string) => COLORS[ALIASES[words] ?? words]

/**
 * The color a typed name means, as a lowercase hex color, or null when it isn't a color this knows. Takes hex too
 * ("#c0392b"), and words in front like "light", "dark", "dusty", or "pastel" ("dusty lilac", "light sage").
 */
export function colorFromName(text: string): string | null {
  const words = text
    .toLowerCase()
    .replace(/[-_]/g, ' ')
    .replace(/[^a-z0-9# ]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (words.length === 0) return null
  if (words.length === 1 && words[0].startsWith('#')) return normalizeHex(words[0])
  // A whole name it knows wins ("light blue", "baby pink"), before reading "light" or "baby" as a change.
  const exact = lookup(words.join(' '))
  if (exact) return exact
  const changes: ((c: Hsl) => Hsl)[] = []
  while (words.length > 1 && MODIFIERS[words[0]]) {
    changes.push(MODIFIERS[words.shift()!])
    const base = lookup(words.join(' '))
    // The word nearest the color changes it first: "dark dusty pink" is a dusty pink, darkened.
    if (base) return toHex(changes.reduceRight((c, change) => change(c), toHsl(base)))
  }
  return null
}
