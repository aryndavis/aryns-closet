import { describe, expect, it } from 'vitest'
import type { Item, Outfit } from '../lib/types'
import { closetReducer, emptyCloset, imagePaths, type ClosetState } from './closetData'

const outfit = (id: string): Outfit => ({ id, photoPath: `o/${id}.jpg`, wornOn: '2026-12-01', caption: '', createdAt: '2026-12-01T00:00:00Z' })
const item = (id: string, cutout = true): Item =>
  ({ id, category: 'top', name: id, colorHex: '#fff', colorName: 'white', cutoutPath: cutout ? `i/${id}.png` : null, notes: '', createdAt: '2026-12-01T00:00:00Z' }) as Item

const closet = (): ClosetState => ({
  outfits: [outfit('o1')],
  items: [item('i1'), item('i2')],
  links: [
    { outfitId: 'o1', itemId: 'i1' },
    { outfitId: 'o1', itemId: 'i2' },
  ],
  urls: new Map([['o/o1.jpg', 'url-o1']]),
})

describe('closetReducer', () => {
  it('replaces everything on load and empties on clear', () => {
    const loaded = closetReducer(emptyCloset(), { type: 'loaded', data: closet(), urls: new Map([['a', 'b']]) })
    expect(loaded.outfits).toHaveLength(1)
    expect(loaded.urls.get('a')).toBe('b')
    expect(closetReducer(loaded, { type: 'cleared' })).toEqual(emptyCloset())
  })

  it('merges renewed links, keeping ones it did not renew', () => {
    const state = { ...closet(), urls: new Map([['new', 'kept'], ['o/o1.jpg', 'old']]) }
    const next = closetReducer(state, { type: 'urls-renewed', urls: new Map([['o/o1.jpg', 'fresh']]) })
    expect(Object.fromEntries(next.urls)).toEqual({ new: 'kept', 'o/o1.jpg': 'fresh' })
  })

  it('puts a saved outfit and its new pieces first', () => {
    const next = closetReducer(closet(), {
      type: 'outfit-saved',
      outfit: outfit('o2'),
      items: [item('i3')],
      links: [{ outfitId: 'o2', itemId: 'i3' }],
      urls: new Map([['o/o2.jpg', 'url-o2']]),
    })
    expect(next.outfits.map((o) => o.id)).toEqual(['o2', 'o1'])
    expect(next.items.map((i) => i.id)).toEqual(['i3', 'i1', 'i2'])
    expect(next.links).toHaveLength(3)
    expect(next.urls.get('o/o2.jpg')).toBe('url-o2')
    expect(next.urls.get('o/o1.jpg')).toBe('url-o1')
  })

  it('deleting an outfit or a piece also drops its tags', () => {
    expect(closetReducer(closet(), { type: 'outfit-deleted', id: 'o1' })).toMatchObject({ outfits: [], links: [] })
    const withoutPiece = closetReducer(closet(), { type: 'item-deleted', id: 'i1' })
    expect(withoutPiece.items.map((i) => i.id)).toEqual(['i2'])
    expect(withoutPiece.links).toEqual([{ outfitId: 'o1', itemId: 'i2' }])
  })

  it('updates one outfit or piece in place', () => {
    const renamed = closetReducer(closet(), { type: 'item-updated', item: { ...item('i2'), name: 'tee' } })
    expect(renamed.items.map((i) => i.name)).toEqual(['i1', 'tee'])
    const recaptioned = closetReducer(closet(), { type: 'outfit-updated', outfit: { ...outfit('o1'), caption: 'brunch' } })
    expect(recaptioned.outfits[0].caption).toBe('brunch')
  })
})

describe('imagePaths', () => {
  it('lists outfit photos and the cutouts that exist', () => {
    expect(imagePaths({ outfits: [outfit('o1')], items: [item('i1'), item('i2', false)] })).toEqual(['o/o1.jpg', 'i/i1.png'])
  })
})
