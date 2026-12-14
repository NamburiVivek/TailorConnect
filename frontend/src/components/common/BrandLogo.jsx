import { Scissors } from 'lucide-react';
import { BRAND } from '../../constants/tailoring';

/**
 * SHAPE brand lockup with gold tailor-scissors emblem.
 * @param {{ variant?: 'dark' | 'light', size?: 'sm' | 'md' | 'lg', badge?: string }} props
 */
export function BrandLogo({ variant = 'dark', size = 'md', badge }) {
  const textColor = variant === 'dark' ? 'text-white' : 'text-navy';
  const subColor = variant === 'dark' ? 'text-gold-light/85' : 'text-bronze';
  const iconBox =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const titleSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${iconBox} flex items-center justify-center rounded-xl border border-gold/40 bg-navy-800/90 text-gold-light shadow-sm`}
      >
        <Scissors className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-2">
          <span
            className={`${titleSize} font-serif font-semibold tracking-[0.14em] ${textColor}`}
          >
            {BRAND.name}
          </span>
          {badge ? (
            <span className="rounded-full border border-gold/40 bg-gold/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-gold-light">
              {badge}
            </span>
          ) : null}
        </div>
        <span
          className={`mt-1 text-[9px] font-medium uppercase tracking-[0.28em] ${subColor}`}
        >
          {BRAND.tagline}
        </span>
      </div>
    </div>
  );
}
