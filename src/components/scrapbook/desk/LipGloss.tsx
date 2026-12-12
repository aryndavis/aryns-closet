import { useId } from 'react'

/** Glossy craft supply for the desk. Gradient ids come from useId so several copies never clash. */
export function LipGloss({ className }: { className: string }) {
  const id = useId()
  return (
    <svg className={`craft lip-gloss ${className}`} viewBox="0 0 60 200">
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5b3f63" />
          <stop offset="0.35" stopColor="#2b1d2f" />
          <stop offset="0.7" stopColor="#4a3352" />
          <stop offset="1" stopColor="#1c1220" />
        </linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffd6ec" />
          <stop offset="0.4" stopColor="#ff6fb8" />
          <stop offset="1" stopColor="#d81f7d" />
        </linearGradient>
      </defs>
      <rect x="16" y="4" width="28" height="66" rx="10" fill={`url(#${id}c)`} stroke="#2b1d2f" strokeWidth="3" />
      <path d="M16 20 h28 M16 28 h28" stroke="#6e5578" strokeWidth="1.5" />
      <rect x="21" y="9" width="4" height="56" rx="2" fill="#fff" opacity="0.45" />
      <rect x="11" y="68" width="38" height="128" rx="13" fill={`url(#${id}t)`} stroke="#2b1d2f" strokeWidth="3" />
      <rect x="11" y="68" width="38" height="12" rx="4" fill="#c2186f" opacity="0.5" />
      <rect x="16" y="84" width="7" height="104" rx="3.5" fill="#fff" opacity="0.6" />
      <g fill="#fff">
        <circle cx="35" cy="98" r="2.2" />
        <circle cx="29" cy="120" r="1.6" />
        <circle cx="39" cy="138" r="2" />
        <circle cx="31" cy="158" r="1.4" />
        <circle cx="40" cy="176" r="1.8" />
        <path d="M36 110l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
      </g>
    </svg>
  )
}
