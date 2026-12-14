/**
 * Reusable bespoke tailoring button component.
 * Variants: primary (navy), gold (CTA), outline (sand/bronze), ghost, darkOutline
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  const variants = {
    primary:
      'bg-navy-btn text-white hover:bg-navy-700 border border-navy-btn shadow-sm',
    gold:
      'bg-gold-light text-navy hover:bg-gold border border-gold-light font-semibold shadow-gold',
    outline:
      'bg-white text-navy border border-sand hover:border-bronze hover:text-bronze',
    darkOutline:
      'bg-transparent text-white border border-white/25 hover:border-gold-light hover:text-gold-light',
    ghost:
      'bg-transparent text-navy hover:bg-cream-card',
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs rounded-lg',
    md: 'px-5 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3 text-base rounded-xl',
  };

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-gold/50 disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
