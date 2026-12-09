/** Plain inline wrapper (the old "magnetic" hover effect was removed for a calmer, hand-built feel). */
export function Magnetic({ children, className }: { children: React.ReactNode; strength?: number; className?: string }) {
  return <div className={`inline-block ${className ?? ''}`}>{children}</div>;
}
