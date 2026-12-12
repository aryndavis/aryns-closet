import type { ReactNode } from 'react'
import { seeded, tilt } from './seeded'
import { Tape } from './Tape'

export type PaperKind = 'note' | 'sticky' | 'kraft' | 'card'

interface PaperProps {
  kind?: PaperKind
  /** Handwritten heading at the top of the paper. */
  label?: string
  children: ReactNode
  className?: string
  /** Sticky-note color. */
  tone?: 'pink' | 'yellow'
  seed?: string
}

/** A scrap of paper taped into the scrapbook: notebook page (no tape), sticky note, kraft paper, or cardstock. */
export function Paper({ kind = 'card', label, children, className = '', tone, seed = label ?? kind }: PaperProps) {
  return (
    <section className={`paper paper-${kind}${tone ? ` sticky-${tone}` : ''} ${className}`} style={tilt(seed, kind === 'sticky' ? 5 : 2.5)} aria-label={label}>
      {kind !== 'note' && <Tape variant={Math.floor(seeded(seed, 3) * 4)} className="paper-tape" />}
      {label && <p className="paper-label">{label}</p>}
      {children}
    </section>
  )
}
