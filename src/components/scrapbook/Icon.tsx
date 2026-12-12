import { useId, type ReactNode } from 'react'

export type IconName = 'heart' | 'lips' | 'butterfly' | 'crown' | 'heel'

/** Each icon's shapes, plus where its glossy highlight sits (inside the shape, top-left-ish). */
const ICONS: Record<IconName, { shape: ReactNode; shine: [number, number] }> = {
  heart: { shape: <path d="M32 57C10 41 4 29 8 18c4-10 18-12 24 0 6-12 20-10 24 0 4 11-2 23-24 39z" />, shine: [22, 20] },
  lips: {
    shape: (
      <>
        <path d="M4 31c10-13 20-13 28-7 8-6 18-6 28 7-10 4-20 4-28 2-8 2-18 2-28-2z" />
        <path d="M4 31c10 4 20 4 28 2 8 2 18 2 28-2-8 16-20 20-28 20S12 47 4 31z" />
        <path className="icon-line" d="M8 31c10 3 18 3 24 1 6 2 14 2 24-1" />
      </>
    ),
    shine: [19, 26],
  },
  butterfly: {
    shape: (
      <>
        <path d="M31 30C20 6 4 8 6 22c2 10 15 12 25 8z" />
        <path d="M33 30C44 6 60 8 58 22c-2 10-15 12-25 8z" />
        <path d="M31 33c-10 1-21 9-17 19 4 8 15-1 17-17z" />
        <path d="M33 33c10 1 21 9 17 19-4 8-15-1-17-17z" />
        <rect x="29.5" y="20" width="5" height="28" rx="2.5" />
        <path className="icon-line" d="M31 21c-2-6-6-9-9-10M33 21c2-6 6-9 9-10" />
      </>
    ),
    shine: [18, 19],
  },
  crown: {
    shape: (
      <>
        <path d="M8 46l4-28 12 14 8-20 8 20 12-14 4 28z" />
        <rect x="8" y="46" width="48" height="8" rx="3" />
        <circle cx="32" cy="38" r="3.5" className="icon-gem" />
      </>
    ),
    shine: [17, 37],
  },
  heel: { shape: <path d="M5 45c0-8 7-10 13-8 11 4 19-6 27-15 4-4 10-4 13 0v6c-6 0-8 4-8 12l-2 16h-4V42c-5 5-15 9-25 9H9c-3 0-4-2-4-6z" />, shine: [27, 43] },
}

/** Glossy, chrome-pink Bratz-style icons. Decorative unless given a label. */
export function Icon({ name, className = '', label }: { name: IconName; className?: string; label?: string }) {
  const gradient = useId()
  const { shape, shine } = ICONS[name]
  const [cx, cy] = shine
  return (
    <svg className={`bratz-icon icon-${name} ${className}`} viewBox="0 0 64 64" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#ffe0f0" />
          <stop offset="0.45" stopColor="#ff5fae" />
          <stop offset="1" stopColor="#c21f7a" />
        </linearGradient>
      </defs>
      <g fill={`url(#${gradient})`}>{shape}</g>
      <ellipse className="icon-shine" cx={cx} cy={cy} rx="6" ry="3.5" transform={`rotate(-30 ${cx} ${cy})`} />
    </svg>
  )
}
