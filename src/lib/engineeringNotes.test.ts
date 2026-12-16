import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { notePhoto, NOTES, noteUrl } from './engineeringNotes'

describe('engineering notes', () => {
  it('lists notes newest first, with real dates', () => {
    const dates = NOTES.map((note) => note.date)
    expect(dates).toEqual([...dates].sort().reverse())
    for (const date of dates) expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date)
  })

  it('has a photo for every note', () => {
    for (const { slug } of NOTES) expect(existsSync(`public${notePhoto(slug)}`), slug).toBe(true)
  })

  it('links to the note on arynlynn.com', () => {
    expect(noteUrl('closet-color-theory')).toBe('https://arynlynn.com/engineering-notes/closet-color-theory')
  })
})
