// Decides which clothing items in a photo are fully visible, from the segmentation model's per-label masks.
// Pure functions (no model, no canvas), so the rules can be tested directly. The worker uses these.
import type { Category } from '../lib/types'
import type { Rejection } from './protocol'

/** Mask pixels allowed in the photo's border before an item counts as cut off. */
export const EDGE_TOLERANCE = 12

/** Anything smaller than this share of the photo is model noise, not a half-hidden item. */
export const NOISE_AREA = 0.0008

export type Group = { kind: string; category: Category; labels: string[]; minArea: number }

// Labels come from the Fashionpedia model (see src/vision/model.json), which tells a jacket from the shirt under it.
/** Worn over everything else on the upper body. */
const OUTER_LAYERS = ['jacket', 'coat', 'cardigan', 'vest']

export const GROUPS: Group[] = [
  { kind: 'top', category: 'top', labels: ['shirt, blouse', 'top, t-shirt, sweatshirt', 'sweater'], minArea: 0.008 },
  { kind: 'jacket', category: 'jacket', labels: OUTER_LAYERS, minArea: 0.008 },
  { kind: 'pants', category: 'bottom', labels: ['pants'], minArea: 0.008 },
  { kind: 'shorts', category: 'bottom', labels: ['shorts'], minArea: 0.006 },
  { kind: 'skirt', category: 'bottom', labels: ['skirt'], minArea: 0.006 },
  { kind: 'dress', category: 'dress', labels: ['dress', 'jumpsuit'], minArea: 0.01 },
  { kind: 'shoes', category: 'shoes', labels: ['shoe'], minArea: 0.002 },
  { kind: 'hat', category: 'accessory', labels: ['hat'], minArea: 0.003 },
  { kind: 'bag', category: 'accessory', labels: ['bag, wallet'], minArea: 0.003 },
  { kind: 'scarf', category: 'accessory', labels: ['scarf'], minArea: 0.003 },
  { kind: 'belt', category: 'accessory', labels: ['belt'], minArea: 0.002 },
]

/**
 * Parts the model labels on their own (a jacket's sleeves, a shirt's collar…). Each one is joined back to the
 * piece it touches most. Sleeves, lapels and hoods go to the outer layer when there is one, since that's what
 * covers the arms.
 */
const PARTS = ['sleeve', 'hood', 'collar', 'lapel', 'epaulette', 'neckline', 'pocket', 'zipper', 'buckle', 'applique', 'bead', 'bow', 'flower', 'fringe', 'ribbon', 'rivet', 'ruffle', 'sequin', 'tassel']
const OUTER_PARTS = new Set(['sleeve', 'lapel', 'hood', 'epaulette'])
/** Outer layers with no sleeves of their own, so a shirt's sleeves under them stay with the shirt. */
const SLEEVELESS = ['vest']
/** How far (in pixels) around a part to look for the piece it belongs to. */
const TOUCH = 3

export type Box = { minX: number; minY: number; maxX: number; maxY: number }

/** Labels each connected blob of a mask: which blob every pixel is in (-1 for none), and each blob's size. */
function components(mask: Uint8Array, w: number, h: number) {
  const component = new Int32Array(w * h).fill(-1)
  const sizes: number[] = []
  const stack: number[] = []
  const visit = (n: number, label: number) => {
    if (mask[n] && component[n] === -1) {
      component[n] = label
      stack.push(n)
    }
  }
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start] || component[start] !== -1) continue
    const label = sizes.length
    let size = 0
    visit(start, label)
    while (stack.length) {
      const p = stack.pop()!
      size++
      const x = p % w
      if (p >= w) visit(p - w, label)
      if (p + w < mask.length) visit(p + w, label)
      if (x > 0) visit(p - 1, label)
      if (x < w - 1) visit(p + 1, label)
    }
    sizes.push(size)
  }
  return { component, sizes }
}

/** Keep only sizable connected blobs, dropping specks the model mislabels. */
export function cleanMask(mask: Uint8Array, w: number, h: number) {
  const { component, sizes } = components(mask, w, h)
  // A loop, not Math.max(...sizes): spreading a very noisy mask's components can overflow the call stack.
  const largest = sizes.reduce((a, b) => Math.max(a, b), 0)
  const keep = sizes.map((s) => s >= largest * 0.15 && s >= w * h * NOISE_AREA)
  const cleaned = new Uint8Array(w * h)
  for (let i = 0; i < mask.length; i++) if (component[i] >= 0 && keep[component[i]]) cleaned[i] = 1
  return cleaned
}

/** Area, bounding box, and how many pixels sit in each 2-pixel border of the photo. */
export function measure(mask: Uint8Array, w: number, h: number) {
  let area = 0
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  const edges = { top: 0, bottom: 0, left: 0, right: 0 }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue
      area++
      if (x < minX) minX = x
      if (x > maxX) maxX = x
      if (y < minY) minY = y
      if (y > maxY) maxY = y
      if (y < 2) edges.top++
      if (y >= h - 2) edges.bottom++
      if (x < 2) edges.left++
      if (x >= w - 2) edges.right++
    }
  }
  return { area, box: { minX, minY, maxX, maxY } as Box, edges }
}

export interface VisibleItem {
  group: Group
  mask: Uint8Array
  area: number
  /** Share of the photo the item covers (0 to 1). */
  share: number
  box: Box
}

/**
 * Joins each part blob (a sleeve, a lapel…) to the garment it touches most, so a jacket's cutout includes its
 * sleeves. Returns the garment masks only; parts that touch nothing are dropped.
 */
export function attachParts(labelMasks: Map<string, Uint8Array>, w: number, h: number): Map<string, Uint8Array> {
  const garments = new Map([...labelMasks].filter(([label]) => !PARTS.includes(label)).map(([label, mask]) => [label, mask.slice()]))
  // Outer layers that aren't noise, largest first. An open jacket's body can be tiny next to its sleeves, so the bar
  // is the noise level, not the jacket's minimum size.
  const minOuter = NOISE_AREA * w * h
  const size = (mask: Uint8Array) => mask.reduce((sum, on) => sum + on, 0)
  const outer = [...garments]
    .filter(([label, mask]) => OUTER_LAYERS.includes(label) && size(mask) >= minOuter)
    .sort((a, b) => size(b[1]) - size(a[1]))
    .map(([label]) => label)
  for (const part of PARTS) {
    const mask = labelMasks.get(part)
    if (!mask) continue
    const { component, sizes } = components(mask, w, h)
    // For each blob, how many pixels of each garment sit within TOUCH pixels of it.
    const touching = sizes.map(() => new Map<string, number>())
    for (let i = 0; i < mask.length; i++) {
      if (component[i] < 0) continue
      const x = i % w
      const y = (i - x) / w
      for (const [label, garment] of garments) {
        let near = 0
        for (let row = Math.max(0, y - TOUCH); row <= Math.min(h - 1, y + TOUCH); row++) {
          for (let col = Math.max(0, x - TOUCH); col <= Math.min(w - 1, x + TOUCH); col++) near += garment[row * w + col]
        }
        if (near) touching[component[i]].set(label, (touching[component[i]].get(label) ?? 0) + near)
      }
    }
    const owners = touching.map((counts) => {
      const ranked = [...counts].sort((a, b) => b[1] - a[1]).map(([label]) => label)
      if (!ranked.length) return undefined
      // Sleeves, lapels and hoods belong to the outer layer when there's a real one: the arms are inside the jacket's
      // sleeves even where they only touch the shirt. Vests have no sleeves, so a shirt's sleeves stay with the shirt.
      const candidates = OUTER_PARTS.has(part) ? outer.filter((label) => !(part === 'sleeve' && SLEEVELESS.includes(label))) : []
      return ranked.find((label) => candidates.includes(label)) ?? candidates[0] ?? ranked[0]
    })
    for (let i = 0; i < mask.length; i++) {
      const owner = component[i] >= 0 ? owners[component[i]] : undefined
      if (owner) garments.get(owner)![i] = 1
    }
  }
  return garments
}

/**
 * Splits what the model found into items that are fully visible (worth cataloging) and rejections
 * (cut off at the photo's edge, or too small / mostly hidden). Noise is dropped silently.
 */
export function assessItems(modelMasks: Map<string, Uint8Array>, w: number, h: number): { visible: VisibleItem[]; rejections: Rejection[] } {
  const labelMasks = attachParts(modelMasks, w, h)
  const union = (labels: string[]) => {
    const merged = new Uint8Array(w * h)
    for (const label of labels) {
      const mask = labelMasks.get(label)
      if (mask) for (let i = 0; i < merged.length; i++) merged[i] |= mask[i]
    }
    return merged
  }

  // If anything worn on the legs runs off the bottom of the photo, the feet aren't in frame,
  // so any "shoes" the model sees are something else (bags, cameras, hands…).
  const lowerBody = measure(cleanMask(union(['pants', 'shorts', 'skirt', 'dress', 'jumpsuit', 'tights, stockings', 'leg warmer']), w, h), w, h)
  const feetOutOfFrame = lowerBody.edges.bottom > EDGE_TOLERANCE
  // Real shoes sit at the bottom of the outfit. With shorts or a short skirt and the legs cut off, nothing runs off
  // the bottom, so "shoes" level with the clothes (a bag at the hip) are skipped too.
  const besideTheClothes = (box: Box) => lowerBody.area > 0 && (box.minY + box.maxY) / 2 < lowerBody.box.minY + 0.75 * (lowerBody.box.maxY - lowerBody.box.minY)

  const visible: VisibleItem[] = []
  const rejections: Rejection[] = []
  const total = w * h

  for (const group of GROUPS) {
    if (!group.labels.some((label) => labelMasks.has(label))) continue
    const mask = cleanMask(union(group.labels), w, h)
    const { area, box, edges } = measure(mask, w, h)
    const share = area / total
    if (share < NOISE_AREA) continue
    if (group.category === 'shoes' && (feetOutOfFrame || besideTheClothes(box))) continue

    const cutSides = (Object.keys(edges) as (keyof typeof edges)[]).filter((side) => edges[side] > EDGE_TOLERANCE)
    if (cutSides.length > 0) {
      rejections.push({ kind: group.kind, reason: `cut off at the ${cutSides.join(' and ')} of the photo` })
      continue
    }
    if (share < group.minArea) {
      rejections.push({ kind: group.kind, reason: 'too small or mostly hidden in the photo' })
      continue
    }
    visible.push({ group, mask, area, share, box })
  }
  return { visible, rejections }
}

/**
 * Shrinks a mask by `radius` pixels on every side (a square erosion), so colors sampled from it skip the edge, where
 * the model's mask spills onto skin, the background, or the next piece. Pixels outside the photo count as outside the
 * mask. Uses a two-pass distance transform, so it costs the same for any radius.
 */
export function erodeMask(mask: Uint8Array, w: number, h: number, radius: number): Uint8Array {
  if (radius <= 0) return mask.slice()
  // How far each pixel is from the nearest pixel outside the mask (chessboard distance, capped at radius + 1).
  const cap = radius + 1
  const dist = new Uint16Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (!mask[i]) continue
      const up = y > 0 ? dist[i - w] : 0
      const left = x > 0 ? dist[i - 1] : 0
      const upLeft = y > 0 && x > 0 ? dist[i - w - 1] : 0
      const upRight = y > 0 && x < w - 1 ? dist[i - w + 1] : 0
      dist[i] = Math.min(cap, 1 + Math.min(up, left, upLeft, upRight))
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x
      if (!mask[i]) continue
      const down = y < h - 1 ? dist[i + w] : 0
      const right = x < w - 1 ? dist[i + 1] : 0
      const downRight = y < h - 1 && x < w - 1 ? dist[i + w + 1] : 0
      const downLeft = y < h - 1 && x > 0 ? dist[i + w - 1] : 0
      dist[i] = Math.min(dist[i], 1 + Math.min(down, right, downRight, downLeft))
    }
  }
  const eroded = new Uint8Array(w * h)
  for (let i = 0; i < eroded.length; i++) if (dist[i] > radius) eroded[i] = 1
  return eroded
}

/** How far (in pixels of the 640px scan) to shrink an item's mask before sampling its colors. See samplingMask. */
export const SAMPLE_EROSION = 3

/**
 * The part of an item's mask to sample colors from: the mask shrunk by `radius` pixels, or by less when that would
 * leave under a third of it (thin straps, belts, and small shoes). Falls back to the whole mask at radius 0.
 */
export function samplingMask(mask: Uint8Array, w: number, h: number, radius = SAMPLE_EROSION): Uint8Array {
  const area = mask.reduce((sum, on) => sum + on, 0)
  for (let r = radius; r > 0; r--) {
    const eroded = erodeMask(mask, w, h, r)
    if (eroded.reduce((sum, on) => sum + on, 0) * 3 >= area) return eroded
  }
  return mask.slice()
}
