// The engineering notes about this closet, newest first, shown on the Engineering notes page. The notes themselves
// live on arynlynn.com. Each photo is a smaller copy of one from the note, in public/engineering-notes/.

export interface EngineeringNote {
  /** The note's address on arynlynn.com, after /engineering-notes/. Its photo has the same name. */
  slug: string
  title: string
  /** ISO date (YYYY-MM-DD) it was posted. */
  date: string
  summary: string
  /** Describes the photo. */
  alt: string
  width: number
  height: number
}

export const NOTES: EngineeringNote[] = [
  {
    slug: 'closet-color-theory',
    title: 'Teaching my closet to see color the way I do',
    date: '2026-12-16',
    summary: 'How outfit roulette uses color theory, and why a photo of a piece isn’t the same as its color.',
    alt: 'Aryn in a yellow puffer and blue Nikes, next to a color wheel showing the two colors directly across from each other.',
    width: 1200,
    height: 903,
  },
  {
    slug: 'closet-scanner-layers',
    title: 'How I got my closet scanner to tell a jacket from the shirt under it',
    date: '2026-12-03',
    summary: 'Swapping the closet’s clothing model for one that sees layers, and shrinking it to run in the browser.',
    alt: 'Three of Aryn’s layered outfits, each above a copy where the scanner has colored every piece.',
    width: 1200,
    height: 1166,
  },
]

export const ALL_NOTES_URL = 'https://arynlynn.com/engineering-notes'
export const noteUrl = (slug: string) => `${ALL_NOTES_URL}/${slug}`
export const notePhoto = (slug: string) => `/engineering-notes/${slug}.jpg`
