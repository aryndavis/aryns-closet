import { describe, expect, it } from 'vitest'
import { colorFromName } from './colorWords'
import { suggestColorName } from './itemColor'

const SCANNER_NAMES = [
  'black', 'charcoal', 'gray', 'silver', 'white', 'cream', 'beige', 'tan', 'dark brown', 'brown', 'burgundy', 'red', 'coral', 'orange', 'mustard',
  'yellow', 'olive', 'sage', 'green', 'teal', 'light blue', 'slate', 'denim', 'blue', 'navy', 'lavender', 'purple', 'pink', 'hot pink',
]

const hsl = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const s = max === min ? 0 : (max - min) / (l > 0.5 ? 2 - max - min : max + min)
  return { s, l }
}

describe('colorFromName', () => {
  it('knows the names clothes are sold under', () => {
    expect(colorFromName('butter yellow')).toBe('#f6e39b')
    expect(colorFromName('Dusty Rose')).toBe('#c99a9e')
    expect(colorFromName('periwinkle')).toBe('#a8b4e8')
  })

  it('gives back every name the scanner uses as that same name', () => {
    for (const name of SCANNER_NAMES) {
      expect(suggestColorName(colorFromName(name)!), name).toBe(name)
    }
  })

  it('reads other spellings, hyphens, extra spaces, and hex', () => {
    expect(colorFromName('grey')).toBe(colorFromName('gray'))
    expect(colorFromName('navy blue')).toBe(colorFromName('navy'))
    expect(colorFromName('  off-white ')).toBe(colorFromName('off white'))
    expect(colorFromName('#C0392B')).toBe('#c0392b')
  })

  it('makes a color lighter, darker, or grayer for a word in front', () => {
    const sage = hsl(colorFromName('sage')!)
    expect(hsl(colorFromName('light sage')!).l).toBeGreaterThan(sage.l + 0.05)
    expect(hsl(colorFromName('dark sage')!).l).toBeLessThan(sage.l - 0.05)
    const lilac = hsl(colorFromName('lilac')!)
    expect(hsl(colorFromName('dusty lilac')!).s).toBeLessThan(lilac.s - 0.1)
    // Two words stack: darker and grayer than plain pink.
    const pink = hsl(colorFromName('pink')!)
    const both = hsl(colorFromName('dark dusty pink')!)
    expect(both.l).toBeLessThan(pink.l - 0.05)
    expect(both.s).toBeLessThan(pink.s - 0.1)
  })

  it('takes a whole name it knows over reading its first word as a change', () => {
    expect(colorFromName('baby pink')).toBe('#f8c8dc')
    expect(colorFromName('light blue')).toBe('#a0c3e1')
  })

  it('returns nothing for words that aren’t a color it knows', () => {
    for (const text of ['', '   ', 'sparkly', 'light', 'dark sparkly', 'blue-ish thing', '#12345', 'navy and white']) {
      expect(colorFromName(text), text).toBeNull()
    }
  })
})
