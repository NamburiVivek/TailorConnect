import { ADMIN_ORDER_STATUSES } from '../../constants/tailoring';

/**
 * Pastel status pill matching the design tokens for order/production states.
 * @param {{ status: keyof typeof ADMIN_ORDER_STATUSES | 'current', label?: string, className?: string }} props
 */
export function StatusChip({ status, label, className = '' }) {
  if (status === 'current') {
    return (
      <span
        className={`inline-flex items-center rounded-full border border-[#9FD0B0] bg-status-completed px-2.5 py-0.5 text-xs font-semibold text-status-completed-text ${className}`}
      >
        {label || 'Current'}
      </span>
    );
  }

  const meta = ADMIN_ORDER_STATUSES[status] || ADMIN_ORDER_STATUSES.pending;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.chipClass} ${className}`}
    >
      {label || meta.label}
    </span>
  );
}
