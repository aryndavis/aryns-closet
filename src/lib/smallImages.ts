// Small copies of stored photos, for the lookbook, closet board, and shuffle, where a photo shows a few hundred
// pixels wide. The full photo stays for the outfit and piece pages and the color picker. A small copy sits next to
// its original ("…/abc.jpg" → "…/abc.small.jpg", "…/def.png" → "…/def.small.webp"), so no database column is
// needed, and a photo without one yet (older uploads, demo mode) just shows the full photo.

/** Longest side of a small copy, in pixels: outfit photos show about 300px wide, stickers at most 140px. */
export const SMALL_SIDE = { outfit: 900, sticker: 320 } as const

/** Where the small copy of a stored image lives. Stickers' small copies are WebP: about 8 times smaller than PNG. */
export const smallPath = (path: string) => (kindOf(path) === 'sticker' ? path.replace(/\.[a-z0-9]+$/i, '.small.webp') : path.replace(/(\.[a-z0-9]+)$/i, '.small$1'))

export const isSmallPath = (path: string) => /\.small\.[a-z0-9]+$/i.test(path)

/** Outfit photos are JPEGs, stickers are PNGs (they need their see-through background). */
function kindOf(path: string) {
  return path.toLowerCase().endsWith('.png') ? 'sticker' : 'outfit'
}

/** The small copy's link when there is one, otherwise the full photo's. */
export function pickImageUrl(urls: Map<string, string>, path: string | null, small: boolean): string | undefined {
  if (!path) return undefined
  return (small ? urls.get(smallPath(path)) : undefined) ?? urls.get(path)
}

/**
 * Makes a small copy of `blob`, the image stored at `path`: JPEG for outfit photos, WebP for stickers (it keeps the
 * see-through background). A browser that can't make WebP gives a PNG instead; it's stored with its own type, so it
 * still shows. Never makes an image bigger.
 */
export async function shrinkImage(blob: Blob, path: string): Promise<Blob> {
  const kind = kindOf(path)
  const bitmap = await createImageBitmap(blob)
  const scale = Math.min(1, SMALL_SIDE[kind] / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const type = kind === 'sticker' ? 'image/webp' : 'image/jpeg'
  return new Promise((resolve, reject) =>
    canvas.toBlob((small) => (small ? resolve(small) : reject(new Error('Couldn’t shrink that photo.'))), type, 0.82),
  )
}
