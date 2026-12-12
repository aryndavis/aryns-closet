import { useId } from 'react'

/** Glossy craft supply for the desk. Gradient ids come from useId so several copies never clash. */
export function Stapler({ className }: { className: string }) {
  const id = useId()
  return (
    <svg className={`craft stapler ${className}`} viewBox="0 0 170 84">
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0.1" y2="1">
          <stop offset="0" stopColor="#ffc2e2" />
          <stop offset="0.45" stopColor="#ff3d9a" />
          <stop offset="1" stopColor="#b3125f" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9a7ff" />
          <stop offset="1" stopColor="#7b4fd6" />
        </linearGradient>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#cfd8e2" />
          <stop offset="1" stopColor="#8996a6" />
        </linearGradient>
      </defs>
      <rect x="8" y="60" width="154" height="18" rx="9" fill={`url(#${id}b)`} stroke="#2b1d2f" strokeWidth="3" />
      <rect x="122" y="52" width="30" height="10" rx="3" fill={`url(#${id}m)`} stroke="#2b1d2f" strokeWidth="2.5" />
      <path d="M16 58 Q10 34 32 28 L146 20 Q160 19 159 32 L157 44 Q156 52 146 52 L26 60 Z" fill={`url(#${id}t)`} stroke="#2b1d2f" strokeWidth="3" strokeLinejoin="round" />
      <path d="M34 34 L144 26" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.85" />
      <circle cx="22" cy="58" r="9" fill={`url(#${id}m)`} stroke="#2b1d2f" strokeWidth="2.5" />
      <circle cx="22" cy="58" r="3" fill="#8996a6" />
      <path d="M96 40c-5-4-6-8-3-10 2-2 4-1 5 1 1-2 3-3 5-1 3 2 2 6-5 10z" fill="#f5c443" stroke="#2b1d2f" strokeWidth="1.5" />
      <path d="M20 66 H150" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
    </svg>
  )
}
