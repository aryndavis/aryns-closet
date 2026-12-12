import type { CSSProperties } from 'react'
import { seeded } from './seeded'

/** Cut-out magazine letters, like a ransom note. Screen readers hear the plain text. */
export function RansomText({ text, className = '' }: { text: string; className?: string }) {
  return (
    <span className={`ransom ${className}`} aria-label={text} role="img">
      {[...text].map((char, i) =>
        char === ' ' ? (
          <span key={i} className="ransom-space" aria-hidden="true" />
        ) : (
          <span key={i} aria-hidden="true" className={`ransom-letter rl-${Math.floor(seeded(text, i) * 6)}`} style={{ '--tilt': `${(seeded(text, i + 99) - 0.5) * 14}deg` } as CSSProperties}>
            {char}
          </span>
        ),
      )}
    </span>
  )
}
