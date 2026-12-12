import { useId } from 'react'

/** Glossy craft supply for the desk. Gradient ids come from useId so several copies never clash. */
export function MiniScrapbook({ className }: { className: string }) {
  const id = useId()
  return (
    <svg className={`craft mini-scrapbook ${className}`} viewBox="0 0 130 110">
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9d8ff" />
          <stop offset="0.5" stopColor="#b38bff" />
          <stop offset="1" stopColor="#7b4fd6" />
        </linearGradient>
      </defs>
      <rect x="20" y="14" width="102" height="88" rx="8" fill="#fff8ec" stroke="#2b1d2f" strokeWidth="3" />
      <path d="M24 98 h94 M26 94 h92" stroke="#e7d9c2" strokeWidth="2" />
      <rect x="14" y="8" width="102" height="88" rx="8" fill={`url(#${id}c)`} stroke="#2b1d2f" strokeWidth="3" />
      <g fill="#fff8ec" stroke="#2b1d2f" strokeWidth="2.5">
        <circle cx="14" cy="22" r="5" />
        <circle cx="14" cy="40" r="5" />
        <circle cx="14" cy="58" r="5" />
        <circle cx="14" cy="76" r="5" />
      </g>
      <rect x="64" y="2" width="44" height="14" rx="2" fill="#9fe2c9" opacity="0.9" transform="rotate(12 86 9)" />
      <path d="M60 74C44 62 40 54 43 46c3-7 13-8 17 0 4-8 14-7 17 0 3 8-1 16-17 28z" fill="#ff4fa3" stroke="#2b1d2f" strokeWidth="2.5" />
      <ellipse cx="51" cy="51" rx="4" ry="2.4" fill="#fff" opacity="0.8" transform="rotate(-30 51 51)" />
      <path d="M96 64l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#ffd166" stroke="#2b1d2f" strokeWidth="2" />
      <path d="M24 16 Q30 12 44 12" stroke="#fff" strokeWidth="3" fill="none" opacity="0.7" strokeLinecap="round" />
    </svg>
  )
}
