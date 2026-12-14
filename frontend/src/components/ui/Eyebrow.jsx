export function Eyebrow({ children, light = false, className = '' }) {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <span
        className={`text-xs font-semibold uppercase tracking-[0.2em] ${
          light ? 'text-gold-light' : 'text-bronze'
        }`}
      >
        {children}
      </span>
      <span
        className={`h-px w-8 ${light ? 'bg-gold/50' : 'bg-bronze/35'}`}
        aria-hidden="true"
      />
    </div>
  );
}
