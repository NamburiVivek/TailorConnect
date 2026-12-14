export function Card({ children, className = '', soft = false, padding = 'p-6', ...props }) {
  const base = soft
    ? 'rounded-2xl border border-sand/80 bg-cream-card/70'
    : 'rounded-2xl border border-sand/80 bg-white shadow-card';

  return (
    <div className={`${base} ${padding} ${className}`} {...props}>
      {children}
    </div>
  );
}
