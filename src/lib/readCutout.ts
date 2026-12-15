// Reads a stored cutout sticker back into pixels in the browser, so an existing piece can be checked for a pattern
// without scanning its photo again.
import { cutoutPattern, type PatternReading } from '../vision/pattern'

/**
 * Loads the cutout at `url` and reads it for a pattern, the same way the scanner reads a new cutout. It loads as an
 * image rather than with fetch, since the site's content security policy lets images (not fetches) come from blob:
 * links, which is where demo mode keeps cutouts. crossOrigin keeps the canvas readable for Supabase's signed links.
 */
export async function checkCutoutPattern(url: string): Promise<PatternReading> {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = url
  try {
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth
    canvas.height = image.naturalHeight
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(image, 0, 0)
    return cutoutPattern(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
  } catch {
    throw new Error('Couldn’t load the cutout.')
  }
}
