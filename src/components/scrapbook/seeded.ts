import { type CSSProperties } from 'react'

/** Stable pseudo-random number in [0, 1) from a string, so layouts don't jump around between renders. */
export function seeded(seed: string, salt = 0) {
  let hash = 2166136261 ^ salt
  for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619)
  return ((hash >>> 0) % 10000) / 10000
}

/** A CSS tilt for a scrap of paper, between -range/2 and range/2 degrees, stable for its seed. */
export const tilt = (seed: string, range: number) => ({ '--tilt': `${(seeded(seed) - 0.5) * range}deg` }) as CSSProperties
