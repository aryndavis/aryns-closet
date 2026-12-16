import { describe, expect, it } from 'vitest'
import { patternPatch, reviewOrder, uncheckedPieces } from './patternReview'
import type { Item } from './types'

const item = (id: string, patterned?: boolean | null): Item => ({
  id,
  category: 'top',
  name: `${id} top`,
  colorHex: '#123456',
  colorName: 'navy',
  cutoutPath: null,
  notes: 'thrifted',
  createdAt: '',
  patterned,
})

describe('checking older pieces for patterns', () => {
  it('only picks pieces that were never marked, so a piece marked solid is left alone', () => {
    const items = [item('new', null), item('old'), item('solid', false), item('striped', true)]
    expect(uncheckedPieces(items).map((i) => i.id)).toEqual(['new', 'old'])
  })

  it('shows patterned finds first, then pieces it couldn’t read, then solid ones, keeping each group in order', () => {
    const found = (id: string, patterned: boolean | null) => ({ id, patterned, colors: [] })
    const results = [found('a', false), found('b', null), found('c', true), found('d', false), found('e', true)]
    expect(reviewOrder(results).map((r) => r.id)).toEqual(['c', 'e', 'b', 'a', 'd'])
    expect(results[0].id).toBe('a')
  })

  it('saves the pattern and its colors without touching the rest of the piece', () => {
    expect(patternPatch(item('a'), true, ['#000000', '#ffffff'])).toEqual({
      category: 'top',
      name: 'a top',
      notes: 'thrifted',
      patterned: true,
      patternColors: ['#000000', '#ffffff'],
    })
  })

  it('drops the colors when a find is overruled as solid', () => {
    expect(patternPatch(item('a'), false, ['#000000', '#ffffff'])).toMatchObject({ patterned: false, patternColors: [] })
  })
})
