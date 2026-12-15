import { describe, expect, it } from 'vitest'
import { EDGE_TOLERANCE, SAMPLE_EROSION, assessItems, attachParts, cleanMask, erodeMask, measure, samplingMask } from './masks'

// A 100×100 photo: 10,000 pixels, so 1 pixel = 0.0001 of the photo.
const W = 100
const H = 100

/** A mask with filled rectangles [x0, y0, x1, y1] (inclusive). */
function rects(...boxes: [number, number, number, number][]) {
  const mask = new Uint8Array(W * H)
  for (const [x0, y0, x1, y1] of boxes) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) mask[y * W + x] = 1
  return mask
}

const masks = (entries: Record<string, Uint8Array>) => new Map(Object.entries(entries))

describe('assessItems: the happy path', () => {
  it('catalogs a fully visible item with its area and bounding box', () => {
    // Arrange: a top well inside the frame
    const labels = masks({ 'top, t-shirt, sweatshirt': rects([20, 20, 59, 59]) })

    // Act
    const { visible, rejections } = assessItems(labels, W, H)

    // Assert
    expect(rejections).toEqual([])
    expect(visible).toHaveLength(1)
    expect(visible[0].group.kind).toBe('top')
    expect(visible[0].area).toBe(1600)
    expect(visible[0].share).toBeCloseTo(0.16)
    expect(visible[0].box).toEqual({ minX: 20, minY: 20, maxX: 59, maxY: 59 })
  })

  it('counts both shoes as one pair', () => {
    const labels = masks({ pants: rects([40, 40, 60, 80]), shoe: rects([38, 84, 46, 90], [54, 84, 62, 90]) })
    const { visible } = assessItems(labels, W, H)
    expect(visible.map((v) => v.group.kind)).toEqual(['pants', 'shoes'])
  })
})

describe('assessItems: items that are not visible enough', () => {
  it('rejects an item cut off at the bottom of the photo', () => {
    const { visible, rejections } = assessItems(masks({ pants: rects([30, 50, 70, 99]) }), W, H)
    expect(visible).toEqual([])
    expect(rejections).toEqual([{ kind: 'pants', reason: 'cut off at the bottom of the photo' }])
  })

  it('names every side an item is cut off on', () => {
    const { rejections } = assessItems(masks({ dress: rects([0, 0, 40, 60]) }), W, H)
    expect(rejections).toEqual([{ kind: 'dress', reason: 'cut off at the top and left of the photo' }])
  })

  it('rejects an item that is too small or mostly hidden, but larger than noise', () => {
    // A hat needs 0.3% of the photo; this one is 0.2% (20 px).
    const { visible, rejections } = assessItems(masks({ hat: rects([40, 10, 44, 13]) }), W, H)
    expect(visible).toEqual([])
    expect(rejections).toEqual([{ kind: 'hat', reason: 'too small or mostly hidden in the photo' }])
  })

  it('ignores model noise without an error popup', () => {
    // 4 px is under the 0.08% noise floor (8 px).
    expect(assessItems(masks({ belt: rects([50, 50, 51, 51]) }), W, H)).toEqual({ visible: [], rejections: [] })
  })

  it('skips "shoes" when the legs run off the bottom (the feet are not in frame)', () => {
    const labels = masks({ pants: rects([30, 40, 70, 99]), shoe: rects([10, 60, 18, 66]) })
    const { visible, rejections } = assessItems(labels, W, H)
    expect(visible).toEqual([])
    expect(rejections.map((r) => r.kind)).toEqual(['pants']) // no shoe popup
  })
})

describe('assessItems: edge boundaries', () => {
  // The border is 2 pixels deep, so an item touching the bottom with width n puts 2n pixels there.
  it.each([
    { width: 6, borderPixels: 12, cutOff: false },
    { width: 7, borderPixels: 14, cutOff: true },
  ])('an item with $borderPixels pixels in the border is cut off: $cutOff', ({ width, borderPixels, cutOff }) => {
    // Arrange: a tall bag whose base touches the bottom edge
    const bag = rects([50, 70, 50 + width - 1, 99])
    expect(measure(bag, W, H).edges.bottom).toBe(borderPixels)
    expect(EDGE_TOLERANCE).toBe(12)

    // Act
    const { rejections } = assessItems(masks({ 'bag, wallet': bag }), W, H)

    // Assert
    expect(rejections.length > 0).toBe(cutOff)
  })

  it('handles a photo where the model found nothing', () => {
    expect(assessItems(new Map(), W, H)).toEqual({ visible: [], rejections: [] })
    expect(assessItems(masks({ Background: rects([0, 0, 99, 99]) }), W, H)).toEqual({ visible: [], rejections: [] })
  })

  it('handles a 1×1 photo', () => {
    expect(() => assessItems(new Map([['top, t-shirt, sweatshirt', new Uint8Array([1])]]), 1, 1)).not.toThrow()
  })
})

describe('cleanMask', () => {
  it('drops specks smaller than 15% of the main blob, keeps sizable second blobs', () => {
    // Arrange: main blob 400 px, a 30 px speck (7.5%), and a 100 px blob (25%)
    const mask = rects([10, 10, 29, 29], [60, 60, 65, 64], [70, 10, 79, 19])

    // Act
    const cleaned = cleanMask(mask, W, H)

    // Assert
    expect(measure(cleaned, W, H).area).toBe(400 + 100)
    expect(cleaned[62 * W + 62]).toBe(0)
  })

  it('treats only up/down/left/right neighbors as connected (diagonals are separate)', () => {
    const mask = rects([10, 10, 29, 29])
    mask[30 * W + 30] = 1 // touches the blob only diagonally, and is a 1 px speck
    expect(cleanMask(mask, W, H)[30 * W + 30]).toBe(0)
  })

  it('does not overflow the stack on a very noisy mask', () => {
    const noisy = new Uint8Array(W * H).map((_, i) => ((i % W) + Math.floor(i / W)) % 2)
    expect(() => cleanMask(noisy, W, H)).not.toThrow()
  })
})

describe('layers and parts', () => {
  it('finds a jacket and the shirt under it as two pieces', () => {
    // An open jacket: two side panels with the shirt showing between them.
    const labels = masks({ jacket: rects([20, 20, 34, 60], [66, 20, 80, 60]), 'shirt, blouse': rects([35, 20, 65, 60]) })
    const { visible } = assessItems(labels, W, H)
    expect(visible.map((v) => [v.group.kind, v.group.category])).toEqual([
      ['top', 'top'],
      ['jacket', 'jacket'],
    ])
  })

  it('gives the sleeves to the jacket when there is one, even where they touch the shirt', () => {
    const sleeve = rects([10, 20, 19, 50])
    const joined = attachParts(masks({ jacket: rects([30, 20, 34, 60]), 'shirt, blouse': rects([20, 20, 29, 60]), sleeve }), W, H)
    expect(joined.has('sleeve')).toBe(false)
    expect(joined.get('jacket')![30 * W + 15]).toBe(1)
    expect(joined.get('shirt, blouse')![30 * W + 15]).toBe(0)
  })

  it('gives the sleeves to the top when there is no jacket', () => {
    const joined = attachParts(masks({ 'top, t-shirt, sweatshirt': rects([20, 20, 59, 59]), sleeve: rects([10, 20, 19, 40]) }), W, H)
    expect(joined.get('top, t-shirt, sweatshirt')![30 * W + 15]).toBe(1)
  })

  it('joins small parts to the piece they touch, and drops parts that touch nothing', () => {
    const joined = attachParts(masks({ pants: rects([30, 50, 70, 90]), pocket: rects([40, 46, 45, 49], [5, 5, 8, 8]) }), W, H)
    expect(joined.get('pants')![47 * W + 42]).toBe(1)
    expect(joined.get('pants')![6 * W + 6]).toBe(0)
    expect([...joined.keys()]).toEqual(['pants'])
  })

  it('never gives sleeves to a jacket they don’t touch (a stray speck labeled jacket)', () => {
    const joined = attachParts(masks({ 'top, t-shirt, sweatshirt': rects([20, 20, 59, 59]), jacket: rects([90, 90, 91, 91]), sleeve: rects([10, 20, 19, 40]) }), W, H)
    expect(joined.get('top, t-shirt, sweatshirt')![30 * W + 15]).toBe(1)
    expect(joined.get('jacket')![30 * W + 15]).toBe(0)
  })

  it('keeps a shirt’s sleeves with the shirt under a vest', () => {
    const joined = attachParts(masks({ vest: rects([30, 20, 50, 60]), 'shirt, blouse': rects([20, 20, 29, 60]), sleeve: rects([10, 20, 19, 40]) }), W, H)
    expect(joined.get('shirt, blouse')![30 * W + 15]).toBe(1)
    expect(joined.get('vest')![30 * W + 15]).toBe(0)
  })

  it('drops a sleeve that touches nothing, even with a jacket in the photo', () => {
    const joined = attachParts(masks({ jacket: rects([40, 20, 60, 60]), sleeve: rects([5, 5, 10, 15]) }), W, H)
    expect(joined.get('jacket')![10 * W + 7]).toBe(0)
  })
})

describe('shoes with shorts', () => {
  it('skips "shoes" level with the shorts when the legs are cut off (a bag at the hip)', () => {
    const labels = masks({ shorts: rects([35, 50, 65, 70]), shoe: rects([70, 55, 80, 62]) })
    expect(assessItems(labels, W, H).visible.map((v) => v.group.kind)).toEqual(['shorts'])
  })

  it('keeps shoes below the shorts', () => {
    const labels = masks({ shorts: rects([35, 40, 65, 55]), shoe: rects([38, 88, 46, 94], [54, 88, 62, 94]) })
    expect(assessItems(labels, W, H).visible.map((v) => v.group.kind)).toEqual(['shorts', 'shoes'])
  })
})

describe('erodeMask and samplingMask: sampling colors away from the edge', () => {
  const count = (mask: Uint8Array) => mask.reduce((sum, on) => sum + on, 0)

  it('shrinks a rectangle by the radius on every side', () => {
    // A 40×40 square eroded by 3 leaves 34×34.
    const eroded = erodeMask(rects([20, 20, 59, 59]), W, H, 3)
    expect(count(eroded)).toBe(34 * 34)
    expect(eroded).toEqual(rects([23, 23, 56, 56]))
  })

  it('leaves the mask alone at radius 0, and never changes the original', () => {
    const mask = rects([10, 10, 19, 19])
    const copy = erodeMask(mask, W, H, 0)
    expect(copy).toEqual(mask)
    expect(copy).not.toBe(mask)
    erodeMask(mask, W, H, 2)
    expect(count(mask)).toBe(100)
  })

  it('treats the photo border as outside the mask', () => {
    expect(erodeMask(rects([0, 0, 9, 9]), W, H, 2)).toEqual(rects([2, 2, 7, 7]))
  })

  it('erases anything thinner than twice the radius', () => {
    // A 5-pixel strap disappears at radius 3.
    expect(count(erodeMask(rects([10, 10, 14, 80]), W, H, 3))).toBe(0)
  })

  it('drops a stray pixel stuck to the edge of a piece', () => {
    expect(erodeMask(rects([20, 20, 59, 59], [60, 40, 60, 40]), W, H, 1)).toEqual(rects([21, 21, 58, 58]))
  })

  it('samplingMask erodes by 3 when enough of the piece is left', () => {
    expect(SAMPLE_EROSION).toBe(3)
    expect(count(samplingMask(rects([20, 20, 59, 59]), W, H))).toBe(34 * 34)
  })

  it('samplingMask backs off for thin pieces, and keeps the whole mask when nothing else works', () => {
    // 12 wide: radius 3 leaves 6 of 12 columns (half), which is enough.
    expect(count(samplingMask(rects([10, 10, 21, 89]), W, H))).toBe(6 * 74)
    // 8 wide: radius 3 leaves 2 of 8 (a quarter), so it backs off to radius 2, which leaves 4 of 8.
    expect(count(samplingMask(rects([10, 10, 17, 89]), W, H))).toBe(4 * 76)
    // 2 wide: every radius erases it, so the whole mask is sampled.
    expect(count(samplingMask(rects([10, 10, 11, 89]), W, H))).toBe(2 * 80)
  })
})
