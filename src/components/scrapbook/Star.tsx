export function Star({ className = '' }: { className?: string }) {
  return (
    <svg className={`deco-star star-gold ${className}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 1.5l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.6 5.6 21.1 7 14l-5.3-5 7.2-.9z" />
    </svg>
  )
}
