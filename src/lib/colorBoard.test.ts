import { describe, expect, it } from 'vitest'
import { addPatternColor, colorBoardPatch, draftFor, MAX_PATTERN_COLORS, NO_COLOR, withMainColor, withName } from './colorBoard'
import { suggestColorName } from './itemColor'
import type { Item } from './types'

const item = (over: Partial<Item> = {}): Item => ({
  id: 'i1',
  category: 'top',
  name: 'Striped tee',
  colorHex: '#1f2a44',
  colorName: 'navy',
  cutoutPath: null,
  notes: 'thrifted',
  createdAt: '2026-12-01T00:00:00Z',
  patterned: true,
  patternColors: ['#1f2a44', '#ffffff'],
  ...over,
})

describe('the Colors page', () => {
  it('starts each piece from what it has, and a piece with no color from a gray that isn’t saved', () => {
    expect(draftFor(item())).toEqual({ hex: '#1f2a44', name: 'navy', touched: false, hexChosen: true, nameTyped: false, patterned: true, patternColors: ['#1f2a44', '#ffffff'] })
    const blank = item({ colorHex: null, colorName: '', patterned: null, patternColors: undefined })
    expect(draftFor(blank)).toEqual({ hex: NO_COLOR, name: '', touched: false, hexChosen: false, nameTyped: false, patterned: false, patternColors: [] })
    expect(colorBoardPatch(blank, draftFor(blank))).toBeNull()
  })

  it('saves nothing when nothing changed', () => {
    expect(colorBoardPatch(item(), draftFor(item()))).toBeNull()
  })

  it('saves a new main color with its name, and leaves the pattern alone', () => {
    const patch = colorBoardPatch(item(), { ...draftFor(item()), hex: '#C0392B', name: 'brick', touched: true })
    expect(patch).toEqual({ category: 'top', name: 'Striped tee', notes: 'thrifted', colorHex: '#c0392b', colorName: 'brick' })
  })

  it('saves changed pattern colors, cleaned up, and leaves the main color alone', () => {
    const patch = colorBoardPatch(item(), { ...draftFor(item()), patternColors: ['#1F2A44', 'ff69b4', '#ffffff'] })
    expect(patch).toEqual({ category: 'top', name: 'Striped tee', notes: 'thrifted', patterned: true, patternColors: ['#1f2a44', '#ff69b4', '#ffffff'] })
  })

  it('clears the pattern colors when a piece is marked solid', () => {
    expect(colorBoardPatch(item(), { ...draftFor(item()), patterned: false })).toMatchObject({ patterned: false, patternColors: [] })
  })

  it('refuses a pattern color that isn’t a color, or more than three', () => {
    expect(() => colorBoardPatch(item(), { ...draftFor(item()), patternColors: ['#1f2a44', 'pink'] })).toThrow('isn’t a color')
    const four = ['#000000', '#111111', '#222222', '#333333']
    expect(() => colorBoardPatch(item(), { ...draftFor(item()), patternColors: four })).toThrow('up to 3 colors')
  })

  it('adds pattern colors, starting from the main color, up to three', () => {
    expect(MAX_PATTERN_COLORS).toBe(3)
    expect(addPatternColor([], '#1F2A44')).toEqual(['#1f2a44'])
    expect(addPatternColor(['#000000', '#111111'], 'not a color')).toEqual(['#000000', '#111111', NO_COLOR])
    const full = ['#000000', '#111111', '#222222']
    expect(addPatternColor(full, '#ffffff')).toBe(full)
  })

  it('counts a saved name the suggestions wouldn’t give as typed', () => {
    expect(draftFor(item({ colorHex: '#f6e39b', colorName: 'butter yellow' })).nameTyped).toBe(true)
    expect(draftFor(item({ colorHex: '#f6e39b', colorName: suggestColorName('#f6e39b') })).nameTyped).toBe(false)
  })

  it('renames a piece with the suggestion when its color changes, until a name is typed', () => {
    const suggested = draftFor(item())
    expect(withMainColor(suggested, '#c0392b')).toEqual({ hex: '#c0392b', touched: true, hexChosen: true, name: 'red' })
    const typed = { ...suggested, ...withName('butter yellow') }
    expect(typed.nameTyped).toBe(true)
    expect(withMainColor(typed, '#f2dc8a')).toEqual({ hex: '#f2dc8a', touched: true, hexChosen: true })
    // Clearing the name hands it back to the suggestions.
    const cleared = { ...typed, ...withName('  ') }
    expect(cleared.nameTyped).toBe(false)
    expect(withMainColor(cleared, '#19234b').name).toBe('navy')
  })

  it('never saves the gray stand-in as a piece’s color', () => {
    const blank = item({ colorHex: null, colorName: '' })
    const start = draftFor(blank)
    // A name that is a color gives the piece that color.
    expect(colorBoardPatch(blank, { ...start, ...withName('red') })).toMatchObject({ colorHex: '#c81e28', colorName: 'red' })
    // A name that isn't a color needs a color picked too.
    expect(() => colorBoardPatch(blank, { ...start, ...withName('my fave') })).toThrow('Pick a color for it too')
    // Typing a name and clearing it again leaves nothing to save.
    expect(colorBoardPatch(blank, { ...start, ...withName('') })).toBeNull()
    // A picked color saves with the typed name.
    const picked = { ...start, ...withName('my fave') }
    expect(colorBoardPatch(blank, { ...picked, ...withMainColor(picked, '#5a3e8c') })).toMatchObject({ colorHex: '#5a3e8c', colorName: 'my fave' })
  })
})
