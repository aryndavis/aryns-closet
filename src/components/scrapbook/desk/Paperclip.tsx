import { useId } from 'react'

/** Glossy craft supply for the desk. Gradient ids come from useId so several copies never clash. */
export function Paperclip({ className }: { className: string }) {
  const id = useId()
  const d = 'M14 34 V88 a8 8 0 0 0 16 0 V24 a12 12 0 0 0 -24 0 V92 a16 16 0 0 0 32 0 V38'
  return (
    <svg className={`craft paperclip ${className}`} viewBox="0 0 44 120">
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffb3d9" />
          <stop offset="0.5" stopColor="#ff4fa3" />
          <stop offset="1" stopColor="#c2186f" />
        </linearGradient>
      </defs>
      <path d={d} fill="none" stroke="#2b1d2f" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={`url(#${id}p)`} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M7.5 30 V20 a10.5 10.5 0 0 1 12 -9" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      <path d="M7.5 60 V88" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}
