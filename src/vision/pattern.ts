// Tells a patterned piece (stripes, prints, color blocking) from a solid one, from its pixels and mask.
// Pure functions (no model, no canvas), so the rules can be tested directly. The scanner's worker and the item page use these.
// It doesn't name the kind of pattern: on Aryn's photos, a stripes/print/color-blocked guess was right 5 times out of 11.
import { toHex, toLab } from './colors'
import { cleanMask, samplingMask } from './masks'

export type Lab = [number, number, number]

export interface PatternReading {
  patterned: boolean
  /** The pattern's main colors as hex, biggest first (two or three). Empty for a solid piece. */
  colors: string[]
  /** The measurements behind the call, for tuning and the experiment log. */
  stats: {
    /** Pixels read. */
    pixels: number
    /** Each color cluster's share of the piece. */
    shares: number[]
    /** Share of the piece dropped as skin showing through. */
    skinDropped: number
    /** Each pair of strong colors that was different enough to check, with how much they touch, e.g. "hues:1.85". */
    pairs: string[]
  }
}

/** The rules' thresholds, tuned on Aryn's photos (see the PR). Exported so tests and experiments can vary them. */
export const PATTERN_RULES = {
  /** Fewer mask pixels than this and there's too little to tell. */
  minPixels: 600,
  /** Each of the two colors must cover at least this share of the piece. */
  minShare: 0.12,
  /** Colors closer than this (CIE76 ΔE) are one color. */
  mergeDeltaE: 15,
  /** Two colors are different hues when both have at least this chroma and their hues are hueGap apart... */
  colorfulChroma: 15,
  hueGap: 30,
  /** ...or, for muted colors (navy and brown), at least mutedChroma each and mutedHueGap apart. */
  mutedChroma: 10,
  mutedHueGap: 60,
  /** A vivid color next to a muted one of the same hue (orange on brown): chroma this far apart. */
  chromaGap: 25,
  /** A near-gray (chroma under neutralChroma) next to a clear color (chroma at least accentChroma). */
  neutralChroma: 10,
  accentChroma: 18,
  /** Light and dark (black and white) this far apart in lightness. */
  lightDark: 45,
  /** How much two different colors must touch (see contact) to be one pattern rather than two separate areas. */
  minContact: 0.5,
  /** Light and dark must touch more, since a deep shadow beside a highlight can look like black and white. */
  minContactLightDark: 0.8,
}

const dist = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const chroma = (c: Lab) => Math.hypot(c[1], c[2])
const hue = (c: Lab) => (Math.atan2(c[2], c[1]) * 180) / Math.PI
/** Degrees between two colors' hues around the wheel (0 to 180). */
const hueGapOf = (a: Lab, b: Lab) => {
  const gap = Math.abs(hue(a) - hue(b)) % 360
  return Math.min(gap, 360 - gap)
}

/**
 * How two colors differ, if they're really different: two hues, a color next to a neutral, or light and dark (black
 * and white). Null for one color in light and shadow.
 */
export function difference(a: Lab, b: Lab, rules = PATTERN_RULES): 'hues' | 'vivid-muted' | 'color-neutral' | 'light-dark' | null {
  const [ca, cb] = [chroma(a), chroma(b)]
  const hueGap = hueGapOf(a, b)
  if (Math.min(ca, cb) >= rules.colorfulChroma && hueGap >= rules.hueGap) return 'hues'
  if (Math.min(ca, cb) >= rules.mutedChroma && hueGap >= rules.mutedHueGap) return 'hues'
  if (Math.min(ca, cb) < rules.neutralChroma && Math.max(ca, cb) >= rules.accentChroma) return 'color-neutral'
  if (Math.abs(ca - cb) >= rules.chromaGap) return 'vivid-muted'
  if (Math.abs(a[0] - b[0]) >= rules.lightDark) return 'light-dark'
  return null
}

/**
 * Skin showing through a cutout (an off-shoulder neckline, ripped knees, a hand over the piece). A warm, mid-to-light
 * color with more yellow than red. Only ever dropped when it isn't the piece's main color, so tan and camel pieces
 * are safe.
 */
export function looksLikeSkin([L, a, b]: Lab): boolean {
  return L >= 40 && L <= 85 && a >= 8 && a <= 28 && b >= 18 && b <= 45 && b >= 1.3 * a
}

/** Lab back to RGB (D65), for storing a cluster's color. */
function labToRgb([L, a, b]: Lab): [number, number, number] {
  const fy = (L + 16) / 116
  const fx = fy + a / 500
  const fz = fy - b / 200
  const inv = (t: number) => (t ** 3 > 0.008856 ? t ** 3 : (t - 16 / 116) / 7.787)
  const X = inv(fx) * 0.95047
  const Y = inv(fy)
  const Z = inv(fz) * 1.08883
  const lin = [X * 3.2406 + Y * -1.5372 + Z * -0.4986, X * -0.9689 + Y * 1.8758 + Z * 0.0415, X * 0.0557 + Y * -0.204 + Z * 1.057]
  return lin.map((v) => {
    const c = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055
    return Math.min(255, Math.max(0, Math.round(c * 255)))
  }) as [number, number, number]
}

/** Clusters Lab colors with k-means (a deterministic farthest-point start), then merges near-duplicates. */
export function colorClusters(labs: Lab[], k = 5, mergeDeltaE = PATTERN_RULES.mergeDeltaE): Lab[] {
  if (!labs.length) return []
  // Cluster a sample for speed; every pixel is assigned afterwards.
  const step = Math.max(1, Math.floor(labs.length / 4000))
  const sample = labs.filter((_, i) => i % step === 0)
  const byL = [...sample].sort((a, b) => a[0] - b[0])
  const centers: Lab[] = [[...byL[Math.floor(byL.length / 2)]] as Lab]
  while (centers.length < k) {
    let far = sample[0]
    let farD = -1
    for (const s of sample) {
      const d = Math.min(...centers.map((c) => dist(s, c)))
      if (d > farD) [far, farD] = [s, d]
    }
    if (farD < 1) break
    centers.push([...far] as Lab)
  }
  const assign = new Array<number>(sample.length).fill(0)
  for (let iteration = 0; iteration < 10; iteration++) {
    sample.forEach((s, i) => {
      let best = 0
      for (let j = 1; j < centers.length; j++) if (dist(s, centers[j]) < dist(s, centers[best])) best = j
      assign[i] = best
    })
    centers.forEach((c, j) => {
      const members = sample.filter((_, i) => assign[i] === j)
      if (members.length) for (let ch = 0; ch < 3; ch++) c[ch] = members.reduce((sum, m) => sum + m[ch], 0) / members.length
    })
  }
  let clusters = centers.map((center, j) => ({ center, count: assign.filter((a) => a === j).length })).filter((c) => c.count > 0)
  // Merge the closest pair while any two are really one color.
  for (;;) {
    let pair: [number, number] | null = null
    let best = Infinity
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const [a, b] = [clusters[i].center, clusters[j].center]
        const d = dist(a, b)
        // A vivid color in light and shade (an orange print) is one color too, even when its shades are a bit farther apart.
        const vividShades = chroma(a) >= 20 && chroma(b) >= 20 && hueGapOf(a, b) < 20 && d < 25
        if ((d < mergeDeltaE || vividShades) && d < best) [pair, best] = [[i, j], d]
      }
    }
    if (!pair) break
    const [x, y] = [clusters[pair[0]], clusters[pair[1]]]
    const total = x.count + y.count
    const merged = { center: x.center.map((v, ch) => (v * x.count + y.center[ch] * y.count) / total) as Lab, count: total }
    clusters = [...clusters.filter((_, i) => i !== pair![0] && i !== pair![1]), merged]
  }
  return clusters.sort((a, b) => b.count - a.count).map((c) => c.center)
}

/**
 * Reads whether a piece is patterned: two strong, separate colors that each cover a real share of it (minShare).
 * - A small patch of something else (a lining at the collar) is under minShare, so it doesn't count.
 * - Skin showing through is dropped, unless it's the main color.
 * - Light and dark of one color (shadows, folds, sheen, faded denim) only count when they differ a lot in lightness
 *   and are woven together, like black and white stripes.
 * - Two different colors count when they're woven together (stripes, prints) or are both big and clearly different
 *   (color blocking).
 * `rgba` is the image (4 bytes a pixel), `mask` the part of the piece to read (already shrunk away from its edge).
 */
export function detectPattern(rgba: ArrayLike<number>, mask: Uint8Array, w: number, h: number, rules = PATTERN_RULES): PatternReading {
  const index: number[] = []
  const labs: Lab[] = []
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue
    index.push(i)
    labs.push(toLab([rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]]))
  }
  const reading = (colors: string[], stats: Partial<PatternReading['stats']> = {}): PatternReading => ({
    patterned: colors.length > 0,
    colors,
    stats: { pixels: index.length, shares: [], skinDropped: 0, pairs: [], ...stats },
  })
  if (index.length < rules.minPixels) return reading([])

  const centers = colorClusters(labs, 5, rules.mergeDeltaE)
  // Every pixel goes to its nearest color.
  const labels = new Int8Array(w * h).fill(-1)
  const counts = new Array<number>(centers.length).fill(0)
  index.forEach((p, n) => {
    let best = 0
    for (let j = 1; j < centers.length; j++) if (dist(labs[n], centers[j]) < dist(labs[n], centers[best])) best = j
    labels[p] = best
    counts[best]++
  })
  const shares = counts.map((c) => c / index.length)
  const ranked = shares.map((share, j) => ({ share, j })).sort((a, b) => b.share - a.share)
  const main = ranked[0].j
  const skinDropped = ranked.filter(({ j }) => j !== main && looksLikeSkin(centers[j])).reduce((sum, { share }) => sum + share, 0)
  const strong = ranked.filter(({ share, j }) => share >= rules.minShare && (j === main || !looksLikeSkin(centers[j]))).map(({ j }) => j)
  if (strong.length < 2) return reading([], { shares, skinDropped })

  // How often two colors sit right next to each other, compared with two solid blocks of the same size (whose shared
  // edge is about 4 × √area). Pixels 2 or 3 apart are compared, so the blended pixels between them still count.
  // A shadow fades through in-between shades, so its light and dark rarely touch; stripes and prints touch all over.
  // Bigger images blur an edge over more pixels, so it looks a little farther above 400 px.
  const step = Math.max(w, h) > 400 ? 3 : 2
  const contact = (A: number, B: number) => {
    let touching = 0
    for (const p of index) {
      const l = labels[p]
      if (l !== A && l !== B) continue
      const other = l === A ? B : A
      if (p % w < w - step && labels[p + step] === other) touching++
      if (p + step * w < labels.length && labels[p + step * w] === other) touching++
    }
    return touching / (4 * Math.sqrt(Math.min(counts[A], counts[B])))
  }

  // Look for two strong colors that are really different (not one color in light and shadow) and really touch.
  const pairs: string[] = []
  for (let x = 0; x < strong.length; x++) {
    for (let y = x + 1; y < strong.length; y++) {
      const [A, B] = [strong[x], strong[y]]
      const kind = difference(centers[A], centers[B], rules)
      if (!kind) continue
      const c = contact(A, B)
      pairs.push(`${kind}:${c.toFixed(2)}`)
      if (c < (kind === 'light-dark' ? rules.minContactLightDark : rules.minContact)) continue
      // The pattern's colors: these two, plus a third strong color that's different from both (not just a shade).
      const third = strong.find((j) => j !== A && j !== B && difference(centers[j], centers[A], rules) && difference(centers[j], centers[B], rules))
      const colors = [A, B, ...(third === undefined ? [] : [third])].sort((i, j) => counts[j] - counts[i])
      return reading(
        colors.map((j) => toHex(labToRgb(centers[j]))),
        { shares, skinDropped, pairs },
      )
    }
  }
  return reading([], { shares, skinDropped, pairs })
}

/**
 * Reads a cutout sticker (transparent outside the piece) for a pattern: its opaque pixels, cleaned of specks and
 * shrunk away from the edge like the scanner's color sampling, then detectPattern.
 */
export function cutoutPattern(rgba: ArrayLike<number>, w: number, h: number): PatternReading {
  const mask = new Uint8Array(w * h)
  for (let i = 0; i < mask.length; i++) mask[i] = rgba[i * 4 + 3] > 200 ? 1 : 0
  return detectPattern(rgba, samplingMask(cleanMask(mask, w, h), w, h), w, h)
}
