// Picking a color straight off a piece's photo: where a tap lands in the cutout, and the color there. Pure, so it can
// be tested directly; loading the cutout's pixels is in readCutout.ts.

/** How far around the tap to read, in screen pixels, so one stray pixel of thread or shadow doesn't decide. */
const SAMPLE_RADIUS_PX = 2

/** A cutout pixel at least this opaque is the piece; fainter ones are its soft edge or the see-through background. */
const SOLID_ALPHA = 200

/**
 * Where a tap at (x, y) on an image shown at boxW × boxH with object-fit: contain lands in the picture's own
 * pixels, and how many picture pixels fit in one screen pixel. Null for a tap in the empty margin around it.
 */
export function photoPoint(x: number, y: number, boxW: number, boxH: number, naturalW: number, naturalH: number) {
  if (!boxW || !boxH || !naturalW || !naturalH) return null
  const scale = Math.min(boxW / naturalW, boxH / naturalH)
  const left = (boxW - naturalW * scale) / 2
  const top = (boxH - naturalH * scale) / 2
  const px = Math.floor((x - left) / scale)
  const py = Math.floor((y - top) / scale)
  if (px < 0 || py < 0 || px >= naturalW || py >= naturalH) return null
  return { x: px, y: py, radius: Math.max(1, Math.round(SAMPLE_RADIUS_PX / scale)) }
}

/**
 * The color at (x, y) in RGBA pixels `data` (width × height), read from the square `radius` around it: the middle
 * value of each channel among the piece's solid pixels, so a tap on a stripe's edge leans to one stripe instead of
 * blending the two into a third color. Null when most of the square is see-through, since that's the background.
 */
export function sampleHex(data: ArrayLike<number>, width: number, height: number, x: number, y: number, radius: number): string | null {
  const channels: [number[], number[], number[]] = [[], [], []]
  let seen = 0
  for (let py = Math.max(0, y - radius); py <= Math.min(height - 1, y + radius); py++) {
    for (let px = Math.max(0, x - radius); px <= Math.min(width - 1, x + radius); px++) {
      seen++
      const i = (py * width + px) * 4
      if (data[i + 3] < SOLID_ALPHA) continue
      for (let c = 0; c < 3; c++) channels[c].push(data[i + c])
    }
  }
  if (seen === 0 || channels[0].length * 2 < seen) return null
  const middle = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)]
  return `#${channels.map((values) => middle(values).toString(16).padStart(2, '0')).join('')}`
}
