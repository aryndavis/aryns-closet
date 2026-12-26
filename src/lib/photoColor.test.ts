import { describe, expect, it } from 'vitest'
import { photoPoint, sampleHex } from './photoColor'

/** A width × height cutout: left half red, right half white, with a see-through top row. */
function striped(width: number, height: number) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const [r, g, b] = x < width / 2 ? [200, 30, 40] : [250, 250, 250]
      data.set([r, g, b, y === 0 ? 0 : 255], i)
    }
  }
  return data
}

describe('photoPoint', () => {
  it('maps a tap on a square box to a tall picture fitted inside it', () => {
    // A 100 × 200 picture in a 140 × 140 box shows 70 × 140, with 35 px of empty margin on each side.
    expect(photoPoint(70, 70, 140, 140, 100, 200)).toEqual({ x: 50, y: 100, radius: 3 })
    expect(photoPoint(35, 0, 140, 140, 100, 200)).toMatchObject({ x: 0, y: 0 })
    expect(photoPoint(104.9, 139.9, 140, 140, 100, 200)).toMatchObject({ x: 99, y: 199 })
  })

  it('ignores a tap in the margin, or before the picture has loaded', () => {
    expect(photoPoint(20, 70, 140, 140, 100, 200)).toBeNull()
    expect(photoPoint(120, 70, 140, 140, 100, 200)).toBeNull()
    expect(photoPoint(70, 70, 140, 140, 0, 0)).toBeNull()
  })

  it('reads a wider square around the tap from a bigger picture', () => {
    expect(photoPoint(70, 70, 140, 140, 1400, 1400)!.radius).toBe(20)
    expect(photoPoint(70, 70, 140, 140, 70, 70)!.radius).toBe(1)
  })
})

describe('sampleHex', () => {
  const data = striped(20, 10)

  it('reads the color under the tap', () => {
    expect(sampleHex(data, 20, 10, 3, 5, 2)).toBe('#c81e28')
    expect(sampleHex(data, 20, 10, 16, 5, 2)).toBe('#fafafa')
  })

  it('picks one stripe at a stripe’s edge instead of blending them', () => {
    const edge = sampleHex(data, 20, 10, 10, 5, 2)
    expect(['#c81e28', '#fafafa']).toContain(edge)
  })

  it('skips see-through pixels, and gives up on the background', () => {
    expect(sampleHex(data, 20, 10, 3, 1, 1)).toBe('#c81e28')
    const clear = new Uint8ClampedArray(20 * 10 * 4)
    expect(sampleHex(clear, 20, 10, 5, 5, 2)).toBeNull()
  })

  it('stays inside the picture at its corners', () => {
    expect(sampleHex(data, 20, 10, 19, 9, 3)).toBe('#fafafa')
  })
})
