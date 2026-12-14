export function Input({ label, icon: Icon, suffix, hint, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      {label ? (
        <span className="mb-1.5 block text-xs font-semibold text-navy/80">{label}</span>
      ) : null}
      <div className="relative flex items-center">
        {Icon ? (
          <Icon className="pointer-events-none absolute left-3.5 h-4 w-4 text-bronze/80" />
        ) : null}
        <input
          className={`w-full rounded-xl border border-sand bg-cream-light/60 py-2.5 text-sm text-navy placeholder:text-navy/40 transition-colors focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/25 ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${suffix ? 'pr-12' : 'pr-3.5'}`}
          {...props}
        />
        {suffix ? (
          <span className="pointer-events-none absolute right-3.5 text-xs font-medium text-navy/55">
            {suffix}
          </span>
        ) : null}
      </div>
      {hint ? <span className="mt-1 block text-xs text-navy/55">{hint}</span> : null}
    </label>
  );
}
