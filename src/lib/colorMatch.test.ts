import { describe, expect, it } from 'vitest'
import { anchorHue, hexToHsl, hueGap, isNeutral, lookColors, PALETTES, paletteFit, pickPalette, type Palette } from './colorMatch'
import { pickWeights, randomLook, shuffleLook, type Slot } from './shuffle'
import type { Category, Item } from './types'

const item = (id: string, category: Category, colorHex: string | null): Item => ({ id, category, name: id, colorHex, colorName: '', cutoutPath: null, notes: '', createdAt: '' })

describe('color rules', () => {
  it('reads hex colors, and nothing else', () => {
    expect(hexToHsl('#ff0000')).toMatchObject({ h: 0, s: 1, l: 0.5, chroma: 1 })
    expect(hexToHsl('00ff00')?.h).toBeCloseTo(120)
    expect(hexToHsl(null)).toBeNull()
    expect(hexToHsl('red')).toBeNull()
  })

  it('treats no color, black, white, grays, cream to camel and denim as neutral', () => {
    // none, black, white, gray, off-white, denim, cream, beige, tan, camel, khaki
    for (const hex of [null, '#000000', '#ffffff', '#808080', '#f5f0e6', '#3b4a63', '#efe6d2', '#e8d8b8', '#d2b48c', '#c19a6b', '#bdb07a']) {
      expect(isNeutral(hex), String(hex)).toBe(true)
    }
    // red, teal, marigold, pink, gold, lime, royal blue
    for (const hex of ['#e63946', '#2a9d8f', '#ffb703', '#ff69b4', '#d9a520', '#80ff00', '#2952e3']) expect(isNeutral(hex), hex).toBe(false)
  })

  it('measures hue gaps the short way round the wheel', () => {
    expect(hueGap(10, 350)).toBe(20)
    expect(hueGap(0, 180)).toBe(180)
    expect(hueGap(90, 450)).toBe(0)
  })

  it('anchors the look on its first colorful piece', () => {
    expect(anchorHue([null, '#000000'])).toBeNull()
    expect(anchorHue(['#111111', '#ff0000', '#00ff00'])).toBe(0)
  })
})

describe('palettes', () => {
  const red = '#ff0000'
  const teal = '#00ffff' // opposite red
  const orange = '#ff8000' // 30° from red
  const blue = '#0000ff' // 240°, a third of the wheel from red

  it('fits each palette to its own spots on the wheel', () => {
    expect(paletteFit(teal, 'complementary', [red])).toBeGreaterThan(0.95)
    expect(paletteFit(teal, 'tonal', [red])).toBeLessThan(0.05)
    expect(paletteFit(orange, 'analogous', [red])).toBeGreaterThan(0.95)
    expect(paletteFit(blue, 'triadic', [red])).toBeGreaterThan(0.95)
    expect(paletteFit(blue, 'complementary', [red])).toBeLessThan(0.05)
    expect(paletteFit('#00ff80', 'split', [red])).toBeGreaterThan(0.95) // 150°
    expect(paletteFit('#80ff00', 'square', [red])).toBeGreaterThan(0.95) // 90°
  })

  it('clash on purpose wants the colors that usually miss', () => {
    const offbeat = '#ffea00' // about 55° from red
    expect(paletteFit(offbeat, 'clash', [red])).toBeGreaterThan(0.9)
    expect(paletteFit(offbeat, 'analogous', [red])).toBeLessThan(0.4)
  })

  it('neutrals fit everything, and neutrals + a pop allows only one colorful piece', () => {
    for (const palette of PALETTES) expect(paletteFit('#000000', palette, [red])).toBeGreaterThan(0.6)
    expect(paletteFit('#000000', 'pop', [red])).toBe(1)
    expect(paletteFit(red, 'pop', [])).toBe(1)
    expect(paletteFit(orange, 'pop', [red])).toBeLessThan(0.1)
  })

  it('labels a look by the colors it actually has', () => {
    expect(lookColors([null, '#000000'], 'triadic')).toBe('neutrals')
    expect(lookColors([red, '#000000'], 'triadic')).toBe('pop')
    expect(lookColors([red, blue], 'triadic')).toBe('triadic')
  })

  it('lets any color set the anchor while the look is still neutral', () => {
    for (const palette of PALETTES) expect(paletteFit(blue, palette, [null, '#ffffff'])).toBe(1)
  })

  it('kept pieces steer the palette: red with teal leans complementary, never tonal', () => {
    const tally: Partial<Record<Palette, number>> = {}
    for (let i = 0; i < 2000; i++) {
      const palette = pickPalette([red, teal])
      tally[palette] = (tally[palette] ?? 0) + 1
    }
    expect(tally.complementary ?? 0).toBeGreaterThan(500)
    expect(tally.tonal ?? 0).toBeLessThan(40)
  })

  it('comes up with all kinds of palettes when nothing is kept', () => {
    const seen = new Set<Palette>()
    for (let i = 0; i < 500; i++) seen.add(pickPalette([]))
    expect(seen.size).toBe(PALETTES.length)
  })
})

describe('color theory mode', () => {
  const red = item('red top', 'top', '#ff0000')
  const closet = [
    red,
    item('teal skirt', 'bottom', '#00c8c8'),
    item('orange pants', 'bottom', '#ff8000'),
    item('blue pants', 'bottom', '#0000ff'),
    item('black jeans', 'bottom', '#111111'),
    item('shoes', 'shoes', null),
  ]

  it('names the palette the look shows, and builds the look around it', () => {
    let fits = 0
    for (let i = 0; i < 1000; i++) {
      const { look, palette } = shuffleLook(closet, 'separates', new Set<Slot>(), { top: red }, {}, 'match')
      expect(palette).toBe(lookColors([look.top!.colorHex, look.bottom!.colorHex, null], palette as Palette))
      if (palette !== 'neutrals' && paletteFit(look.bottom!.colorHex, palette!, ['#ff0000']) > 0.5) fits++
    }
    expect(fits).toBeGreaterThan(700)
  })

  it('never names a palette the look doesn’t show', () => {
    const neutrals = [item('white tee', 'top', '#ffffff'), item('black jeans', 'bottom', '#111111'), item('shoes', 'shoes', null)]
    for (let i = 0; i < 200; i++) expect(shuffleLook(neutrals, 'separates', new Set<Slot>(), {}, {}, 'match').palette).toBe('neutrals')
    const onePop = [red, item('black jeans', 'bottom', '#111111'), item('shoes', 'shoes', null)]
    for (let i = 0; i < 200; i++) expect(shuffleLook(onePop, 'separates', new Set<Slot>(), {}, {}, 'match').palette).toBe('pop')
  })

  it('recognizes last time’s piece by id, even after the closet reloads', () => {
    const reloaded = closet.map((piece) => ({ ...piece }))
    for (let i = 0; i < 200; i++) expect(randomLook(reloaded, 'separates', new Set<Slot>(), { top: red }, { bottom: closet[1] }).bottom!.id).not.toBe('teal skirt')
  })

  it('still mixes things up: every bottom comes up with the same kept top', () => {
    const tally: Record<string, number> = {}
    for (let i = 0; i < 2000; i++) {
      const id = randomLook(closet, 'separates', new Set<Slot>(), { top: red }, {}, 'match').bottom!.id
      tally[id] = (tally[id] ?? 0) + 1
    }
    for (const id of ['teal skirt', 'orange pants', 'blue pants', 'black jeans']) expect(tally[id], id).toBeGreaterThan(100)
  })

  it('surprise mode stays pure chance, with no palette', () => {
    const tally: Record<string, number> = {}
    for (let i = 0; i < 2000; i++) {
      const { look, palette } = shuffleLook(closet, 'separates', new Set<Slot>(), { top: red }, {}, 'surprise')
      expect(palette).toBeNull()
      tally[look.bottom!.id] = (tally[look.bottom!.id] ?? 0) + 1
    }
    for (const id of ['teal skirt', 'orange pants', 'blue pants', 'black jeans']) expect(tally[id]).toBeGreaterThan(400)
  })

  it('pieces with no saved color count as neutral', () => {
    const plain = [item('top', 'top', null), item('a', 'bottom', null), item('b', 'bottom', null), item('s', 'shoes', null)]
    const tally: Record<string, number> = {}
    for (let i = 0; i < 1000; i++) {
      const id = randomLook(plain, 'separates', new Set<Slot>(), {}, {}, 'match').bottom!.id
      tally[id] = (tally[id] ?? 0) + 1
    }
    expect(tally.a).toBeGreaterThan(350)
    expect(tally.b).toBeGreaterThan(350)
  })

  it('makes last time’s piece less likely, without ruling it out', () => {
    const [teal, orange, blue] = closet.slice(1, 4)
    const fit = (x: Item) => ({ 'teal skirt': 0.9, 'orange pants': 0.5, 'blue pants': 0.004 })[x.id]!
    const { pool, weights } = pickWeights([teal, orange, blue], orange, fit)
    expect(pool).toEqual([teal, orange, blue])
    // Last time's piece keeps 30% of its fit, and a clash keeps the 0.01 floor.
    expect(weights).toEqual([0.9, 0.5 * 0.3, 0.01])
  })

  it('never repeats last time’s piece by pure chance, unless it’s the only one', () => {
    const [teal, orange] = closet.slice(1, 3)
    expect(pickWeights([teal, orange], orange)).toEqual({ pool: [teal], weights: [1] })
    expect(pickWeights([orange], orange)).toEqual({ pool: [orange], weights: [1] })
    expect(pickWeights([orange], orange, () => 0.5)).toEqual({ pool: [orange], weights: [0.5] })
  })
})
