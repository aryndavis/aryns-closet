import { describe, expect, it } from 'vitest'
import { toLab } from './colors'
import { cutoutPattern, detectPattern, difference, looksLikeSkin, PATTERN_RULES } from './pattern'

type RGB = [number, number, number]
const W = 120
const H = 120

/** An RGBA image painted pixel by pixel, and a full mask over it. */
function paint(color: (x: number, y: number) => RGB, alpha: (x: number, y: number) => number = () => 255) {
  const rgba = new Uint8ClampedArray(W * H * 4)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const [r, g, b] = color(x, y)
      rgba.set([r, g, b, alpha(x, y)], (y * W + x) * 4)
    }
  }
  return rgba
}
const full = () => new Uint8Array(W * H).fill(1)

const BLACK: RGB = [20, 20, 20]
const WHITE: RGB = [240, 240, 236]
const RED: RGB = [200, 30, 40]
const BLUE: RGB = [40, 70, 190]
const BROWN: RGB = [95, 60, 40]
const SKIN: RGB = [214, 160, 120]

describe('difference: when two colors are really different', () => {
  const lab = (c: RGB) => toLab(c)

  it('tells two hues apart', () => {
    expect(difference(lab(RED), lab(BLUE))).toBe('hues')
  })

  it('tells a color from a neutral', () => {
    expect(difference(lab(RED), lab([128, 128, 128]))).toBe('color-neutral')
  })

  it('tells light from dark', () => {
    expect(difference(lab(BLACK), lab(WHITE))).toBe('light-dark')
  })

  it('tells a vivid color from a muted one of the same hue (an orange print on brown)', () => {
    expect(difference(lab([192, 96, 61]), lab([59, 38, 32]))).toBe('vivid-muted')
  })

  it('calls one color in light and shadow the same', () => {
    expect(difference(lab([200, 30, 40]), lab([150, 22, 30]))).toBeNull()
    expect(difference(lab([240, 240, 236]), lab([190, 190, 186]))).toBeNull()
  })
})

describe('looksLikeSkin', () => {
  it('spots skin tones, and not brown, orange, or tan clothes', () => {
    expect(looksLikeSkin(toLab(SKIN))).toBe(true)
    expect(looksLikeSkin(toLab([200, 145, 110]))).toBe(true)
    expect(looksLikeSkin(toLab(BROWN))).toBe(false)
    expect(looksLikeSkin(toLab([235, 125, 30]))).toBe(false)
    expect(looksLikeSkin(toLab([158, 151, 129]))).toBe(false)
  })
})

describe('detectPattern', () => {
  it('reads black and white stripes as patterned, with both colors', () => {
    const stripes = paint((_x, y) => (Math.floor(y / 6) % 2 ? WHITE : BLACK))
    const reading = detectPattern(stripes, full(), W, H)
    expect(reading.patterned).toBe(true)
    expect(reading.colors).toHaveLength(2)
    expect(reading.colors.map((hex) => parseInt(hex.slice(1, 3), 16) > 128).sort()).toEqual([false, true])
  })

  it('reads two big blocks of different colors (color blocking) as patterned', () => {
    const blocks = paint((x) => (x < W / 2 ? RED : BLUE))
    expect(detectPattern(blocks, full(), W, H).patterned).toBe(true)
  })

  it('reads a solid color as solid', () => {
    const reading = detectPattern(
      paint(() => RED),
      full(),
      W,
      H,
    )
    expect(reading).toMatchObject({ patterned: false, colors: [] })
  })

  it('reads a shadow across a white piece as solid, even from white to dark gray', () => {
    // A smooth fade from 240 to 70: light and dark differ a lot, but never touch.
    const shaded = paint((_x, y) => {
      const v = Math.round(240 - (170 * y) / (H - 1))
      return [v, v, v - 4]
    })
    expect(detectPattern(shaded, full(), W, H).patterned).toBe(false)
  })

  it('reads folds (soft light and dark bands of one color) as solid', () => {
    const folds = paint((x) => {
      const shade = 0.75 + 0.25 * Math.sin(x / 6)
      return RED.map((c) => Math.round(c * shade)) as RGB
    })
    expect(detectPattern(folds, full(), W, H).patterned).toBe(false)
  })

  it('ignores a small patch of another color, like a lining showing at the collar', () => {
    // A 30×30 blue patch is 6% of the piece, under the 12% bar.
    const collar = paint((x, y) => (x >= 45 && x < 75 && y < 30 ? BLUE : WHITE))
    expect(detectPattern(collar, full(), W, H).patterned).toBe(false)
  })

  it('ignores skin showing through (an off-shoulder neckline)', () => {
    const neckline = paint((_x, y) => (y < 30 ? SKIN : BROWN))
    const reading = detectPattern(neckline, full(), W, H)
    expect(reading.patterned).toBe(false)
    expect(reading.stats.skinDropped).toBeCloseTo(0.25, 2)
  })

  it('says solid when there are too few pixels to tell', () => {
    const mask = new Uint8Array(W * H)
    for (let i = 0; i < PATTERN_RULES.minPixels - 1; i++) mask[i] = 1
    const stripes = paint((_x, y) => (Math.floor(y / 2) % 2 ? WHITE : BLACK))
    expect(detectPattern(stripes, mask, W, H)).toMatchObject({ patterned: false, colors: [] })
  })

  it('only reads pixels inside the mask', () => {
    // Stripes outside the mask, solid red inside it.
    const image = paint((x, y) => (x < 60 ? RED : Math.floor(y / 6) % 2 ? WHITE : BLACK))
    const mask = new Uint8Array(W * H)
    for (let y = 0; y < H; y++) for (let x = 0; x < 60; x++) mask[y * W + x] = 1
    expect(detectPattern(image, mask, W, H).patterned).toBe(false)
  })
})

describe('cutoutPattern', () => {
  it('reads the opaque part of a cutout and skips the transparent rest', () => {
    // Opaque stripes in the middle; the transparent edge is painted red, which must not count.
    const cutout = paint(
      (x, y) => (x < 20 || x >= 100 ? RED : Math.floor(y / 6) % 2 ? WHITE : BLACK),
      (x) => (x < 20 || x >= 100 ? 0 : 255),
    )
    const reading = cutoutPattern(cutout, W, H)
    expect(reading.patterned).toBe(true)
    expect(reading.colors.every((hex) => Math.abs(parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(3, 5), 16)) < 20)).toBe(true)
  })

  it('reads a solid cutout as solid', () => {
    expect(cutoutPattern(paint(() => BLUE, (x) => (x < 10 ? 0 : 255)), W, H).patterned).toBe(false)
  })
})
