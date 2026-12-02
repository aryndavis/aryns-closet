import { describe, expect, it } from 'vitest'
import prompts from './top-or-jacket.json'
import { isJacket, jacketChance } from './topOrJacket'

const describing = (answer: string) => prompts.descriptions.find((d) => d.answer === answer)!.vector

describe('jacket or top', () => {
  it('is sure when a picture matches a jacket description, and not when it matches a top', () => {
    expect(jacketChance(describing('jacket'))).toBeGreaterThan(0.9)
    expect(jacketChance(describing('top'))).toBeLessThan(0.1)
    expect(isJacket(describing('jacket'))).toBe(true)
    expect(isJacket(describing('top'))).toBe(false)
  })

  it('does not care how long the embedding is', () => {
    const scaled = describing('jacket').map((v) => v * 7)
    expect(jacketChance(scaled)).toBeCloseTo(jacketChance(describing('jacket')), 6)
  })

  it('has descriptions for both answers, all the same size', () => {
    expect(new Set(prompts.descriptions.map((d) => d.answer))).toEqual(new Set(['jacket', 'top']))
    expect(new Set(prompts.descriptions.map((d) => d.vector.length))).toEqual(new Set([512]))
  })
})
