import { useId } from 'react'

/** Glossy craft supply for the desk. Gradient ids come from useId so several copies never clash. */
export function PlatformHeel({ className }: { className: string }) {
  const id = useId()
  return (
    <svg className={`craft platform-heel ${className}`} viewBox="0 0 150 110">
      <defs>
        <linearGradient id={`${id}u`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#ffc2e2" />
          <stop offset="0.45" stopColor="#ff3d9a" />
          <stop offset="1" stopColor="#b3125f" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9a7ff" />
          <stop offset="1" stopColor="#8c5fe0" />
        </linearGradient>
      </defs>
      <path d="M104 62 L124 60 L120 104 L106 104 Z" fill={`url(#${id}s)`} stroke="#2b1d2f" strokeWidth="3" strokeLinejoin="round" />
      <path d="M6 88 Q6 104 22 104 L72 104 Q82 104 84 96 L86 86 Q60 92 6 88 Z" fill={`url(#${id}s)`} stroke="#2b1d2f" strokeWidth="3" strokeLinejoin="round" />
      <path
        d="M6 88 Q4 68 26 64 Q48 60 66 66 Q84 52 104 36 Q124 22 130 36 L128 62 L104 64 Q92 78 86 86 Q60 92 6 88 Z"
        fill={`url(#${id}u)`}
        stroke="#2b1d2f"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M104 36 Q118 6 134 22" fill="none" stroke="#2b1d2f" strokeWidth="7" strokeLinecap="round" />
      <path d="M104 36 Q118 6 134 22" fill="none" stroke="#ff4fa3" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M18 74 Q34 66 56 70" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.85" />
      <path d="M90 52 Q102 42 114 36" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
      <path d="M74 74c-5-4-6-8-3-10 2-2 4-1 5 1 1-2 3-3 5-1 3 2 2 6-5 10z" fill="#f5c443" stroke="#2b1d2f" strokeWidth="1.5" />
    </svg>
  )
}
