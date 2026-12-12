export function Tape({ variant = 0, className = '' }: { variant?: number; className?: string }) {
  return <span className={`tape tape-${variant % 4} ${className}`} aria-hidden="true" />
}
