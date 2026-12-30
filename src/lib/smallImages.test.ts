import { describe, expect, it } from 'vitest'
import { isSmallPath, pickImageUrl, smallPath } from './smallImages'

describe('smallPath', () => {
  it('puts the small copy next to its original: JPEG for outfit photos, WebP for stickers', () => {
    expect(smallPath('u1/outfits/abc.jpg')).toBe('u1/outfits/abc.small.jpg')
    expect(smallPath('u1/items/def.png')).toBe('u1/items/def.small.webp')
  })

  it('tells small copies from originals', () => {
    expect(isSmallPath('u1/outfits/abc.small.jpg')).toBe(true)
    expect(isSmallPath('u1/items/def.small.webp')).toBe(true)
    expect(isSmallPath('u1/outfits/abc.jpg')).toBe(false)
  })
})

describe('pickImageUrl', () => {
  const urls = new Map([
    ['u1/outfits/a.jpg', 'full-a'],
    ['u1/outfits/a.small.jpg', 'small-a'],
    ['u1/outfits/b.jpg', 'full-b'],
  ])

  it('uses the small copy where the photo shows small', () => {
    expect(pickImageUrl(urls, 'u1/outfits/a.jpg', true)).toBe('small-a')
  })

  it('falls back to the full photo when there is no small copy yet', () => {
    expect(pickImageUrl(urls, 'u1/outfits/b.jpg', true)).toBe('full-b')
  })

  it('uses the full photo where the photo shows large', () => {
    expect(pickImageUrl(urls, 'u1/outfits/a.jpg', false)).toBe('full-a')
  })

  it('has nothing for a piece with no cutout', () => {
    expect(pickImageUrl(urls, null, true)).toBeUndefined()
  })
})
