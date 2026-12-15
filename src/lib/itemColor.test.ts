import { describe, expect, it } from 'vitest'
import { theoryLook, type Slot } from './shuffle'
import { colorEdit, MAX_COLOR_NAME, normalizeHex, suggestColorName } from './itemColor'
import type { Category, Item } from './types'

const piece = (id: string, category: Category, colorHex: string | null, colorName = ''): Item => ({ id, category, name: id, colorHex, colorName, cutoutPath: null, notes: '', createdAt: '' })

describe('normalizeHex', () => {
  it('lowercases and adds the #', () => {
    expect(normalizeHex('#C0392B')).toBe('#c0392b')
    expect(normalizeHex('c0392b')).toBe('#c0392b')
    expect(normalizeHex('  #00ff80 ')).toBe('#00ff80')
  })

  it('rejects anything that isn’t a 6-digit hex color', () => {
    expect(normalizeHex('#fff')).toBeNull()
    expect(normalizeHex('red')).toBeNull()
    expect(normalizeHex('#12345g')).toBeNull()
    expect(normalizeHex('')).toBeNull()
  })
})

describe('suggestColorName', () => {
  it('names colors like the scanner does', () => {
    expect(suggestColorName('#1a2347')).toBe('navy')
    expect(suggestColorName('#f5f5f2')).toBe('white')
    expect(suggestColorName('#6e1a2d')).toBe('burgundy')
    expect(suggestColorName('nope')).toBe('')
  })
})

describe('colorEdit', () => {
  const scanned = { colorHex: '#5e574a', colorName: 'dark brown' }

  it('leaves the color alone when nothing changed', () => {
    expect(colorEdit(scanned, '#5E574A', 'dark brown')).toEqual({})
  })

  it('saves a new color with the name given', () => {
    expect(colorEdit(scanned, '#C0C0C8', 'silver')).toEqual({ colorHex: '#c0c0c8', colorName: 'silver' })
  })

  it('renames without changing the color', () => {
    expect(colorEdit(scanned, '#5e574a', '  metallic silver ')).toEqual({ colorHex: '#5e574a', colorName: 'metallic silver' })
  })

  it('fills in a blank name with the suggested one', () => {
    expect(colorEdit(scanned, '#1a2347', '   ')).toEqual({ colorHex: '#1a2347', colorName: 'navy' })
  })

  it('cuts a long name to what the database takes', () => {
    expect(colorEdit(scanned, '#1a2347', 'x'.repeat(60)).colorName).toBe('x'.repeat(MAX_COLOR_NAME))
  })

  it('gives a piece with no saved color one', () => {
    expect(colorEdit({ colorHex: null, colorName: '' }, '#6e1a2d', 'burgundy')).toEqual({ colorHex: '#6e1a2d', colorName: 'burgundy' })
  })

  it('refuses a color that isn’t a hex color', () => {
    expect(() => colorEdit(scanned, 'blue', 'blue')).toThrow('Pick a color first.')
  })
})

describe('outfit roulette uses the fixed color', () => {
  it('a top fixed from gray to red makes a complementary look with a teal skirt', () => {
    const closet = [piece('top', 'top', '#7f7f7f', 'gray'), piece('teal skirt', 'bottom', '#00c8c8'), piece('shoes', 'shoes', null)]
    expect(theoryLook(closet, 'separates', new Set<Slot>(), {}, {}, 'complementary')).toBeNull()

    const fixed = closet.map((item) => (item.id === 'top' ? { ...item, ...colorEdit(item, '#ff0000', '') } : item))
    expect(fixed[0]).toMatchObject({ colorHex: '#ff0000', colorName: 'red' })
    const result = theoryLook(fixed, 'separates', new Set<Slot>(), {}, {}, 'complementary')
    expect(result?.palette).toBe('complementary')
    expect(Object.values(result!.look).map((item) => item!.id)).toEqual(['top', 'teal skirt', 'shoes'])
  })
})
