import { describe, expect, it } from 'vitest'
import { changeDate, CHANGES } from './changelog'

describe('changelog', () => {
  it('lists real dates, newest first', () => {
    for (const { date } of CHANGES) expect(Number.isNaN(Date.parse(date))).toBe(false)
    const dates = CHANGES.map((c) => c.date)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('shows the calendar date, whatever the time zone', () => {
    expect(changeDate('2026-12-02')).toBe('Dec 2, 2026')
  })
})
