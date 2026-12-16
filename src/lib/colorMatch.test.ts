import { describe, expect, it } from 'vitest'
import { anchorHue, followsTheory, hexToHsl, hueGap, isNeutral, lookColors, PALETTES, paletteFit, pickPalette, THEORIES, theoryChoices, type LookColors, type Palette } from './colorMatch'
import { pickWeights, randomLook, shuffleLook, spinRoulette, theoryLook, type Slot } from './shuffle'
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
      if (palette !== 'neutrals' && paletteFit(look.bottom!.colorHex, palette as Palette, ['#ff0000']) > 0.5) fits++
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

describe('choosing a color theory', () => {
  const red = '#ff0000' // 0°
  const darkRed = '#990000' // 0°, darker
  const orange = '#ff8000' // 30°
  const rose = '#ff0080' // 330°
  const offbeat = '#ffea00' // about 55°
  const chartreuse = '#80ff00' // 90°
  const green = '#00ff00' // 120°
  const springGreen = '#00ff80' // 150°
  const teal = '#00ffff' // 180°
  const azure = '#0080ff' // 210°
  const blue = '#0000ff' // 240°
  const violet = '#8000ff' // 270°
  const black = '#000000'
  const white = '#ffffff'
  const gray = '#808080'

  it('lists Any first, then every palette, all neutrals, and pattern match', () => {
    expect(THEORIES).toEqual(['any', 'tonal', 'analogous', 'complementary', 'split', 'triadic', 'square', 'pop', 'neutrals', 'pattern', 'clash'])
  })

  it('Any accepts every look', () => {
    expect(followsTheory([], 'any')).toBe(true)
    expect(followsTheory([red, offbeat, blue], 'any')).toBe(true)
  })

  it('tonal: two or more pieces in one color, light or dark', () => {
    expect(followsTheory([red, darkRed, black], 'tonal')).toBe(true)
    expect(followsTheory([red, orange], 'tonal')).toBe(false)
    expect(followsTheory([red, black], 'tonal')).toBe(false)
  })

  it('analogous: neighbors on the wheel, not one color repeated', () => {
    expect(followsTheory([red, orange], 'analogous')).toBe(true)
    expect(followsTheory([rose, red, orange, white], 'analogous')).toBe(true)
    expect(followsTheory([red, darkRed], 'analogous')).toBe(false)
    expect(followsTheory([red, teal], 'analogous')).toBe(false)
  })

  it('gives schemes with far-apart spots 25° of room, and close ones 20°', () => {
    const at = (hue: number) => {
      const f = (n: number) => {
        const k = (n + hue / 30) % 12
        return Math.round(255 * (0.5 - 0.5 * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      }
      return `#${[f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    }
    expect(followsTheory([red, at(204)], 'complementary')).toBe(true)
    expect(followsTheory([red, at(156)], 'complementary')).toBe(true)
    expect(followsTheory([red, at(206)], 'complementary')).toBe(false)
    expect(followsTheory([red, at(144), at(216)], 'triadic')).toBe(true)
    expect(followsTheory([red, at(146), at(214)], 'triadic')).toBe(false)
    expect(followsTheory([red, at(19)], 'tonal')).toBe(true)
    expect(followsTheory([red, at(22)], 'tonal')).toBe(false)
    expect(followsTheory([red, at(49)], 'analogous')).toBe(true)
    expect(followsTheory([red, at(52)], 'analogous')).toBe(false)
  })

  it('complementary: both sides of the wheel, and nothing else', () => {
    expect(followsTheory([red, teal], 'complementary')).toBe(true)
    expect(followsTheory([red, darkRed, teal, gray], 'complementary')).toBe(true)
    expect(followsTheory([red, blue], 'complementary')).toBe(false)
    expect(followsTheory([red, teal, green], 'complementary')).toBe(false)
  })

  it('split complementary, triadic and square need every spot filled', () => {
    expect(followsTheory([red, springGreen, azure], 'split')).toBe(true)
    expect(followsTheory([red, springGreen], 'split')).toBe(false)
    expect(followsTheory([red, teal], 'split')).toBe(false)
    expect(followsTheory([red, green, blue], 'triadic')).toBe(true)
    expect(followsTheory([red, blue], 'triadic')).toBe(false)
    expect(followsTheory([red, chartreuse, teal, violet], 'square')).toBe(true)
    expect(followsTheory([red, chartreuse, teal], 'square')).toBe(false)
  })

  it('neutrals + a pop: exactly one colorful piece', () => {
    expect(followsTheory([red, black, white], 'pop')).toBe(true)
    expect(followsTheory([red, darkRed], 'pop')).toBe(false)
    expect(followsTheory([black, white], 'pop')).toBe(false)
  })

  it('all neutrals: black, white, gray and pieces with no saved color', () => {
    expect(followsTheory([black, white, gray, null], 'neutrals')).toBe(true)
    expect(followsTheory([null], 'neutrals')).toBe(true)
    expect(followsTheory([red, black], 'neutrals')).toBe(false)
  })

  it('clash on purpose: colors about 55° apart, not neighbors', () => {
    expect(followsTheory([red, offbeat], 'clash')).toBe(true)
    expect(followsTheory([red, orange], 'clash')).toBe(false)
  })

  it('wraps around the wheel near red', () => {
    const crimson = '#ff0040' // 345°
    const scarlet = '#ff4000' // 15°
    expect(Math.round(hexToHsl(crimson)!.h)).toBe(345)
    expect(followsTheory([crimson, red], 'tonal')).toBe(true)
    expect(followsTheory([crimson, scarlet], 'analogous')).toBe(true)
    expect(followsTheory([crimson, '#00ffbf'], 'complementary')).toBe(true) // 345° and 165°
    expect(followsTheory([rose, orange], 'analogous')).toBe(false) // 60° apart across red, with nothing in between
  })

  it('one piece: only neutrals + a pop (or all neutrals) can work', () => {
    expect(theoryChoices([[red]], 'pop')).toEqual([[0]])
    expect(theoryChoices([[red]], 'tonal')).toBeNull()
    expect(theoryChoices([[red]], 'neutrals')).toBeNull()
    expect(theoryChoices([[black]], 'neutrals')).toEqual([[0]])
    expect(theoryChoices([[black]], 'pop')).toBeNull()
  })

  it('pieces with no saved color count as neutral', () => {
    expect(theoryChoices([[null], [null]], 'neutrals')).toEqual([[0], [0]])
    expect(theoryChoices([[null], [null]], 'pop')).toBeNull()
    expect(theoryChoices([[red], [null]], 'pop')).toEqual([[0], [0]])
  })

  it('allows only the pieces that make the theory work', () => {
    // Top: red or black. Bottom: teal, orange or white. Only red with teal is complementary.
    expect(theoryChoices([[red, black], [teal, orange, white]], 'complementary')).toEqual([[0], [0]])
    // Neutrals + a pop: the red top with the white bottom, or the black top with either colorful bottom.
    const pops = new Set<string>()
    for (const roll of [0, 0.2, 0.4, 0.6, 0.8, 0.99]) pops.add(JSON.stringify(theoryChoices([[red, black], [teal, orange, white]], 'pop', () => roll)))
    expect([...pops].sort()).toEqual(['[[0],[2]]', '[[1],[0]]', '[[1],[1]]'])
  })

  it('says when nothing fits, instead of picking another theory', () => {
    expect(theoryChoices([[red], [teal]], 'triadic')).toBeNull()
    expect(theoryChoices([[red, orange], [black]], 'complementary')).toBeNull()
    expect(theoryChoices([[red], []], 'pop')).toBeNull()
    expect(theoryChoices([], 'pop')).toBeNull()
  })
})

describe('roulette with a chosen theory', () => {
  const closet = [
    item('red top', 'top', '#ff0000'),
    item('orange top', 'top', '#ff8000'),
    item('white tee', 'top', '#ffffff'),
    item('teal skirt', 'bottom', '#00c8c8'),
    item('rose pants', 'bottom', '#ff0080'),
    item('blue pants', 'bottom', '#0000ff'),
    item('black jeans', 'bottom', '#111111'),
    item('green shoes', 'shoes', '#00ff00'),
    item('gray shoes', 'shoes', '#808080'),
    item('burgundy shoes', 'shoes', '#800000'),
  ]
  const colors = (look: ReturnType<typeof randomLook>) => Object.values(look).map((piece) => piece!.colorHex)

  it('every look follows the chosen theory exactly, and is named for it', () => {
    for (const theory of ['tonal', 'analogous', 'complementary', 'triadic', 'pop', 'neutrals'] as LookColors[]) {
      for (let i = 0; i < 100; i++) {
        const result = theoryLook(closet, 'separates', new Set<Slot>(), {}, {}, theory)
        expect(result, theory).not.toBeNull()
        expect(Object.keys(result!.look)).toEqual(['top', 'bottom', 'shoes'])
        expect(followsTheory(colors(result!.look), theory), theory).toBe(true)
        expect(result!.palette).toBe(theory)
        expect(lookColors(colors(result!.look), theory as Palette)).toBe(theory)
      }
    }
  })

  it('returns null when the closet can’t make the theory', () => {
    // Square needs four colorful pieces, and a top, bottom and shoes is only three.
    expect(theoryLook(closet, 'separates', new Set<Slot>(), {}, {}, 'square')).toBeNull()
    // Nothing sits 150° or 210° from anything else here.
    expect(theoryLook(closet, 'separates', new Set<Slot>(), {}, {}, 'split')).toBeNull()
  })

  it('keeps kept pieces, and says so when they rule the theory out', () => {
    const blue = closet[5]
    for (let i = 0; i < 50; i++) expect(theoryLook(closet, 'separates', new Set<Slot>(), { bottom: blue }, {}, 'triadic')!.look.bottom!.id).toBe('blue pants')
    expect(theoryLook(closet, 'separates', new Set<Slot>(), { bottom: blue }, {}, 'tonal')).toBeNull()
  })

  it('clears the cards when nothing fits, keeping only kept pieces', () => {
    const previous = { top: closet[0], bottom: closet[3], shoes: closet[7] }
    expect(spinRoulette(closet, 'separates', new Set<Slot>(), {}, previous, 'match', 'square')).toEqual({ look: {}, palette: null, noMatch: 'square' })
    const blue = closet[5]
    expect(spinRoulette(closet, 'separates', new Set<Slot>(), { bottom: blue }, previous, 'match', 'tonal')).toEqual({ look: { bottom: blue }, palette: null, noMatch: 'tonal' })
  })

  it('a spin that fits has no message, and Any and Surprise me never miss', () => {
    const fits = spinRoulette(closet, 'separates', new Set<Slot>(), {}, {}, 'match', 'complementary')
    expect(fits.noMatch).toBeNull()
    expect(fits.palette).toBe('complementary')
    expect(Object.keys(fits.look)).toEqual(['top', 'bottom', 'shoes'])
    expect(spinRoulette(closet, 'separates', new Set<Slot>(), {}, {}, 'match', 'any').noMatch).toBeNull()
    const surprise = spinRoulette(closet, 'separates', new Set<Slot>(), {}, {}, 'surprise', 'square')
    expect(surprise.noMatch).toBeNull()
    expect(surprise.palette).toBeNull()
  })
})
