import { describe, expect, it, vi } from 'vitest'
import { echoesPattern, followsTheory, lookColors, theoryChoices } from './colorMatch'
import { describePattern, suggestColorName } from './itemColor'
import { shuffleLook, spinRoulette, swatchOf, theoryLook, type Slot } from './shuffle'
import type { Category, Item } from './types'

const piece = (id: string, category: Category, colorHex: string | null, patternColors?: string[]): Item => ({
  id,
  category,
  name: id,
  colorHex,
  colorName: '',
  cutoutPath: null,
  notes: '',
  createdAt: '',
  ...(patternColors ? { patterned: true, patternColors } : { patterned: false, patternColors: [] }),
})

const RED = '#d02030'
const NAVY_RED_PLAID = ['#1b2550', '#d02030']
const BLACK_WHITE = ['#141414', '#f0f0ec']
const plaid = { hex: '#1b2550', pattern: NAVY_RED_PLAID }
const stripes = { hex: '#141414', pattern: BLACK_WHITE }
const none = new Set<Slot>()

describe('echoesPattern', () => {
  it('lets neutrals go with any pattern', () => {
    expect(echoesPattern('#000000', NAVY_RED_PLAID)).toBe(true)
    expect(echoesPattern(null, BLACK_WHITE)).toBe(true)
  })

  it('lets a color go with a pattern that has that color in it, within 20°', () => {
    expect(echoesPattern('#e0283c', NAVY_RED_PLAID)).toBe(true)
    expect(echoesPattern('#2a48d0', ['#2040c0', '#f0f0ec'])).toBe(true)
  })

  it('counts navy in a pattern as a neutral, so it doesn’t bring in bright blues', () => {
    expect(echoesPattern('#2030a0', NAVY_RED_PLAID)).toBe(false)
  })

  it('keeps out a color the pattern doesn’t have', () => {
    expect(echoesPattern('#20a040', NAVY_RED_PLAID)).toBe(false)
    expect(echoesPattern('#e08020', NAVY_RED_PLAID)).toBe(false)
  })

  it('lets only neutrals go with a black and white pattern', () => {
    expect(echoesPattern(RED, BLACK_WHITE)).toBe(false)
    expect(echoesPattern('#808080', BLACK_WHITE)).toBe(true)
  })

  it('matches a red pattern color across the wraparound at 0°/360°', () => {
    // #ff0022 sits near 352°, #ff2200 near 8°: 16° apart across red.
    expect(echoesPattern('#ff2200', ['#ff0022'])).toBe(true)
  })
})

describe('the pattern match theory', () => {
  it('passes one patterned piece with neutrals or its own colors', () => {
    expect(followsTheory([plaid, '#000000', RED], 'pattern')).toBe(true)
    expect(followsTheory([stripes, '#000000', null, '#f5f5f5'], 'pattern')).toBe(true)
  })

  it('passes a patterned piece on its own', () => {
    expect(followsTheory([plaid], 'pattern')).toBe(true)
  })

  it('fails a color the pattern doesn’t have', () => {
    expect(followsTheory([plaid, '#20a040'], 'pattern')).toBe(false)
  })

  it('fails two patterned pieces, or none', () => {
    expect(followsTheory([plaid, stripes], 'pattern')).toBe(false)
    expect(followsTheory(['#000000', RED], 'pattern')).toBe(false)
  })

  it('treats a piece marked patterned by hand (no colors) as going with neutrals only', () => {
    const marked = { hex: RED, pattern: [] }
    expect(followsTheory([marked, '#000000'], 'pattern')).toBe(true)
    expect(followsTheory([marked, RED], 'pattern')).toBe(false)
  })

  it('keeps patterned pieces out of the other theories', () => {
    // Red plaid plus a teal piece would be complementary if the plaid counted as solid red.
    expect(followsTheory([{ hex: RED, pattern: [RED, '#000000'] }, '#20c0c0'], 'complementary')).toBe(false)
    expect(followsTheory([stripes, '#000000'], 'neutrals')).toBe(false)
    expect(followsTheory([stripes, '#000000'], 'any')).toBe(true)
  })

  it('names a look with a patterned piece as a pattern match', () => {
    expect(lookColors([stripes, '#000000'], 'tonal')).toBe('pattern')
    expect(lookColors(['#000000', RED], 'tonal')).toBe('pop')
  })
})

describe('theoryChoices with patterned pieces', () => {
  it('builds a pattern match around the one patterned piece, with only pieces that echo it', () => {
    const slots = [
      [plaid, '#000000'],
      [RED, '#20a040', '#808080'],
    ]
    expect(theoryChoices(slots, 'pattern', () => 0)).toEqual([[0], [0, 2]])
  })

  it('tries each patterned piece and picks among the ones that work', () => {
    const slots = [
      [plaid, stripes],
      [RED, '#000000'],
    ]
    expect(theoryChoices(slots, 'pattern', () => 0)).toEqual([[0], [0, 1]])
    expect(theoryChoices(slots, 'pattern', () => 0.99)).toEqual([[1], [1]])
  })

  it('says nothing fits when there’s no patterned piece, or nothing goes with it', () => {
    expect(theoryChoices([['#000000'], [RED]], 'pattern')).toBeNull()
    expect(theoryChoices([[plaid], ['#20a040']], 'pattern')).toBeNull()
  })

  it('never uses two patterned pieces in one look', () => {
    expect(theoryChoices([[plaid], [stripes]], 'pattern')).toBeNull()
  })

  it('leaves patterned pieces out of a wheel theory and maps the rest back to their places', () => {
    const slots = [
      [stripes, RED],
      ['#20c0c0', plaid],
    ]
    expect(theoryChoices(slots, 'complementary', () => 0)).toEqual([[1], [0]])
    expect(theoryChoices([[stripes], ['#000000']], 'neutrals')).toBeNull()
  })
})

describe('roulette with patterned pieces', () => {
  const closet = [
    piece('plaid shirt', 'top', '#1b2550', NAVY_RED_PLAID),
    piece('red tee', 'top', RED),
    piece('black jeans', 'bottom', '#141414'),
    piece('green skirt', 'bottom', '#20a040'),
    piece('white sneakers', 'shoes', '#f0f0ec'),
  ]

  it('builds a pattern match from the closet', () => {
    const result = theoryLook(closet, 'separates', none, {}, {}, 'pattern')
    expect(result?.palette).toBe('pattern')
    expect(Object.values(result!.look).map((item) => item!.id)).toEqual(['plaid shirt', 'black jeans', 'white sneakers'])
  })

  it('says so when nothing fits a pattern match', () => {
    const solid = closet.filter((item) => item.id !== 'plaid shirt')
    expect(spinRoulette(solid, 'separates', none, {}, {}, 'match', 'pattern')).toEqual({ look: {}, palette: null, noMatch: 'pattern' })
  })

  it('reads a patterned item’s colors as its swatch, and a solid one as just its color', () => {
    expect(swatchOf(closet[0])).toEqual({ hex: '#1b2550', pattern: NAVY_RED_PLAID })
    expect(swatchOf(closet[1])).toEqual({ hex: RED, pattern: null })
    expect(swatchOf({ ...closet[1], patterned: undefined, patternColors: undefined })).toEqual({ hex: RED, pattern: null })
  })

  it('in Any, keeps a kept patterned top with pieces that echo it, and names the look a pattern match', () => {
    const random = vi.spyOn(Math, 'random')
    try {
      for (let i = 0; i < 40; i++) {
        random.mockReturnValue(i / 40)
        const { look, palette } = shuffleLook(closet, 'separates', none, { top: closet[0] }, {}, 'match')
        expect(palette).toBe('pattern')
        expect(look.bottom!.id).toBe(i / 40 < 0.98 ? 'black jeans' : 'green skirt')
      }
    } finally {
      random.mockRestore()
    }
  })
})

describe('describePattern', () => {
  it('names a pattern’s colors, with an Oxford comma for three', () => {
    const [navy, red, white] = ['#1b2550', RED, '#f0f0ec']
    expect(describePattern({ patterned: true, patternColors: [navy, white] })).toBe(`Patterned: ${suggestColorName(navy)} and ${suggestColorName(white)}`)
    expect(describePattern({ patterned: true, patternColors: [navy, red, white] })).toBe(`Patterned: ${suggestColorName(navy)}, ${suggestColorName(red)}, and ${suggestColorName(white)}`)
  })

  it('names each color once when two shades share a name', () => {
    expect(describePattern({ patterned: true, patternColors: ['#141414', '#101010'] })).toBe(`Patterned: ${suggestColorName('#141414')}`)
  })

  it('says just Patterned when it was marked by hand without colors', () => {
    expect(describePattern({ patterned: true, patternColors: [] })).toBe('Patterned')
    expect(describePattern({ patterned: true })).toBe('Patterned')
  })

  it('says nothing for a solid piece, or one that hasn’t been checked', () => {
    expect(describePattern({ patterned: false, patternColors: [] })).toBeNull()
    expect(describePattern({ patterned: null })).toBeNull()
  })
})
