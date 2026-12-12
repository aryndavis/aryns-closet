import { useId } from 'react'

/** Glossy craft supply for the desk. Gradient ids come from useId so several copies never clash. */
export function GlueStick({ className }: { className: string }) {
  const id = useId()
  return (
    <svg className={`craft glue-stick ${className}`} viewBox="0 0 60 200">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#ffe3f2" />
          <stop offset="1" stopColor="#f3b6d6" />
        </linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff9fd0" />
          <stop offset="0.5" stopColor="#ff3d9a" />
          <stop offset="1" stopColor="#c2186f" />
        </linearGradient>
      </defs>
      <rect x="10" y="4" width="40" height="56" rx="12" fill={`url(#${id}c)`} stroke="#2b1d2f" strokeWidth="3" />
      <rect x="15" y="9" width="5" height="44" rx="2.5" fill="#fff" opacity="0.6" />
      <rect x="7" y="56" width="46" height="138" rx="10" fill={`url(#${id}b)`} stroke="#2b1d2f" strokeWidth="3" />
      <rect x="7" y="84" width="46" height="70" fill="#ff4fa3" stroke="#2b1d2f" strokeWidth="2.5" />
      <text x="30" y="119" textAnchor="middle" fontFamily="Shrikhand, Georgia, serif" fontSize="13" fill="#fff" transform="rotate(-90 30 119)">
        GLUE ♡
      </text>
      <rect x="12" y="62" width="5" height="126" rx="2.5" fill="#fff" opacity="0.7" />
    </svg>
  )
}
