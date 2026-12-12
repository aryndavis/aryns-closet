import { useId } from 'react'

/** Glossy craft supply for the desk. Gradient ids come from useId so several copies never clash. */
export function Scissors({ className }: { className: string }) {
  const id = useId()
  return (
    <svg className={`craft scissors ${className}`} viewBox="0 0 220 124">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#cfd8e2" />
          <stop offset="1" stopColor="#8996a6" />
        </linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#ffc2e2" />
          <stop offset="0.45" stopColor="#ff4fa3" />
          <stop offset="1" stopColor="#c2186f" />
        </linearGradient>
        <radialGradient id={`${id}s`} cx="0.35" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fff6c9" />
          <stop offset="0.5" stopColor="#f5c443" />
          <stop offset="1" stopColor="#b8860b" />
        </radialGradient>
      </defs>
      <path d="M92 66 L204 92 Q215 94 212 84 L104 54 Z" fill={`url(#${id}b)`} stroke="#2b1d2f" strokeWidth="3" strokeLinejoin="round" />
      <path d="M110 62 L200 84" stroke="#fff" strokeWidth="2" opacity="0.7" strokeLinecap="round" />
      <path d="M92 58 L204 30 Q215 28 212 38 L104 70 Z" fill={`url(#${id}b)`} stroke="#2b1d2f" strokeWidth="3" strokeLinejoin="round" />
      <path d="M110 58 L200 36" stroke="#fff" strokeWidth="2.4" opacity="0.85" strokeLinecap="round" />
      <path
        fill={`url(#${id}h)`}
        fillRule="evenodd"
        stroke="#2b1d2f"
        strokeWidth="3"
        strokeLinejoin="round"
        d="M100 56 C86 50 74 44 64 38 C60 18 42 8 26 12 C8 16 4 36 14 46 C24 56 46 54 58 46 C70 52 82 58 96 64 Z M24 24 C34 19 48 22 52 32 C54 40 40 44 30 42 C18 40 14 30 24 24 Z"
      />
      <path
        fill={`url(#${id}h)`}
        fillRule="evenodd"
        stroke="#2b1d2f"
        strokeWidth="3"
        strokeLinejoin="round"
        d="M100 66 C86 72 72 78 62 84 C58 104 40 118 22 114 C2 110 0 88 12 78 C24 68 46 70 58 78 C70 72 84 66 96 60 Z M20 86 C32 80 48 84 52 94 C54 104 38 108 26 106 C12 104 8 92 20 86 Z"
      />
      <path d="M14 30 C16 18 28 14 38 15" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.8" />
      <path d="M8 94 C10 82 22 76 34 78" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.8" />
      <circle cx="98" cy="62" r="7" fill={`url(#${id}s)`} stroke="#2b1d2f" strokeWidth="2.5" />
      <path d="M94 62 h8" stroke="#8a6408" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
