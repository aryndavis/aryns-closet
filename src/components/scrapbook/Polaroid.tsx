import type { ReactNode } from 'react'
import { seeded, tilt } from './seeded'
import { Tape } from './Tape'

interface PolaroidProps {
  src?: string
  alt: string
  caption?: ReactNode
  seed: string
  className?: string
  children?: ReactNode
  /** For the first photos on a page: load right away instead of waiting until they're scrolled near. */
  priority?: boolean
}

/** An instant photo with tape at the top and a handwritten caption. */
export function Polaroid({ src, alt, caption, seed, className = '', children, priority = false }: PolaroidProps) {
  return (
    <figure className={`polaroid ${className}`} style={tilt(seed, 7)}>
      <Tape variant={Math.floor(seeded(seed, 7) * 4)} className="polaroid-tape" />
      <div className="polaroid-photo">{src ? <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} /> : <span className="photo-missing">photo unavailable</span>}</div>
      {caption && <figcaption>{caption}</figcaption>}
      {children}
    </figure>
  )
}
