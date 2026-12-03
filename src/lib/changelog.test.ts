import { describe, expect, it } from 'vitest'
import { changeDate, CHANGES } from './changelog'

describe('changelog', () => {
  it('lists real dates, newest first', () => {
    for (const { date } of CHANGES) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      // A real calendar day: '2026-02-30' would roll over to March.
      expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date)
      expect(changeDate(date)).not.toBe('Invalid Date')
    }
    const dates = CHANGES.map((c) => c.date)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('shows the calendar date, whatever the time zone', () => {
    expect(changeDate('2026-12-02')).toBe('Dec 2, 2026')
  })
})
