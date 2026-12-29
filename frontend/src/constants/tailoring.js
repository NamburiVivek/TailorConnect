/**
 * SHAPE — Domain constants, garment taxonomy (Men's & Women's bespoke wear),
 * and bidirectional status mapping between Admin (6 stages) and Customer (4 steps).
 */

export const BRAND = {
  name: 'SHAPE',
  tagline: 'MADE TO MEASURE',
  description: 'Single-shop bespoke tailoring studio crafting garments around your fit and story.',
  supportEmail: 'hello@shape-tailoring.example',
  phone: '+91 98000 00000',
  address: 'Atelier 14, Savile Arcade, Bengaluru',
};

/**
 * Unified garment categories supporting both Men's and Women's bespoke wear.
 */
export const GARMENT_CATEGORIES = [
  { id: 'suits', name: 'Suits & Blazers', audience: 'Men & Unisex', startingPrice: 12500 },
  { id: 'shirts', name: 'Tailored Shirts', audience: 'Men & Women', startingPrice: 2800 },
  { id: 'waistcoats', name: 'Waistcoats & Trousers', audience: 'Men & Women', startingPrice: 4200 },
  { id: 'sherwanis', name: 'Sherwanis & Bandhgalas', audience: 'Men', startingPrice: 18000 },
  { id: 'kurtis-kurtas', name: 'Kurtis & Kurtas', audience: 'Women & Men', startingPrice: 3200 },
  { id: 'suits-salwar', name: 'Suits & Salwar Sets', audience: 'Women', startingPrice: 6500 },
  { id: 'sarees-blouses', name: 'Sarees & Blouses', audience: 'Women', startingPrice: 3800 },
  { id: 'lehengas', name: 'Lehengas', audience: 'Women', startingPrice: 22000 },
  { id: 'gowns-dresses', name: 'Gowns & Dresses', audience: 'Women', startingPrice: 9500 },
  { id: 'tops-tunics', name: 'Tops & Tunics', audience: 'Women', startingPrice: 2600 },
  { id: 'bottom-wear', name: 'Bottom Wear', audience: 'Men & Women', startingPrice: 2400 },
  { id: 'indo-western', name: 'Indo-Western', audience: 'Men & Women', startingPrice: 11000 },
];

/**
 * Admin 6-stage production pipeline mapped to Customer 4-step tracking milestones.
 */
export const ADMIN_ORDER_STATUSES = {
  pending: {
    key: 'pending',
    label: 'Pending',
    customerStepIndex: 0,
    customerLabel: 'Confirmed',
    chipClass: 'bg-status-pending text-status-pending-text border-[#F5C5B6]',
  },
  cutting: {
    key: 'cutting',
    label: 'Cutting',
    customerStepIndex: 1,
    customerLabel: 'Stitching',
    chipClass: 'bg-status-cutting text-status-cutting-text border-[#A9C9E2]',
  },
  stitching: {
    key: 'stitching',
    label: 'In Stitching',
    customerStepIndex: 1,
    customerLabel: 'Stitching',
    chipClass: 'bg-status-stitching text-status-stitching-text border-[#F3C878]',
  },
  finishing: {
    key: 'finishing',
    label: 'Finishing',
    customerStepIndex: 2,
    customerLabel: 'Finishing',
    chipClass: 'bg-status-finishing text-status-finishing-text border-[#CEB6EA]',
  },
  quality_check: {
    key: 'quality_check',
    label: 'Quality Check',
    customerStepIndex: 2,
    customerLabel: 'Finishing',
    chipClass: 'bg-status-qc text-status-qc-text border-[#B4C4EE]',
  },
  completed: {
    key: 'completed',
    label: 'Completed',
    customerStepIndex: 3,
    customerLabel: 'Ready',
    chipClass: 'bg-status-completed text-status-completed-text border-[#9FD0B0]',
  },
  cancelled: {
    key: 'cancelled',
    label: 'Cancelled',
    customerStepIndex: -1,
    customerLabel: 'Cancelled',
    chipClass: 'bg-status-cancelled text-status-cancelled-text border-[#E6B3B3]',
  },
};

export const CUSTOMER_TRACKING_STEPS = ['Confirmed', 'Stitching', 'Finishing', 'Ready'];

/**
 * Maps an internal Admin status key + negotiation/payment state to the simplified
 * Customer progress step & label.
 * Orders remain unconfirmed (`stepIndex: -1`) while Pending Review or Awaiting Payment;
 * once the customer completes payment, step 0 ("Confirmed") activates.
 * @param {keyof typeof ADMIN_ORDER_STATUSES} adminStatus
 * @param {string} [negotiationStatus]
 */
export function mapAdminStatusToCustomer(adminStatus, negotiationStatus = '') {
  const entry = ADMIN_ORDER_STATUSES[adminStatus] || ADMIN_ORDER_STATUSES.pending;

  if (entry.key === 'pending') {
    if (negotiationStatus === 'Pending Review' || negotiationStatus === 'Under Discussion') {
      return {
        stepIndex: -1,
        label: 'Pending Tailor Confirmation',
        badgeLabel: 'Pending Review',
        chipClass: entry.chipClass,
      };
    }
    if (negotiationStatus === 'Awaiting Customer Approval') {
      return {
        stepIndex: -1,
        label: 'Quotation Sent — Approval Needed',
        badgeLabel: 'Approval Needed',
        chipClass: 'bg-status-stitching text-status-stitching-text border-[#F3C878]',
      };
    }
    if (negotiationStatus === 'Awaiting Payment') {
      return {
        stepIndex: -1,
        label: 'Confirmed by Tailor — Payment Required',
        badgeLabel: 'Awaiting Payment',
        chipClass: 'bg-status-stitching text-status-stitching-text border-[#F3C878]',
      };
    }
  }

  return {
    stepIndex: entry.customerStepIndex,
    label: entry.customerLabel,
    badgeLabel:
      entry.key === 'completed'
        ? 'Ready for Pickup'
        : entry.customerLabel === 'Confirmed'
          ? 'Confirmed'
          : 'In Progress',
    chipClass: entry.chipClass,
  };
}

/**
 * Returns true only once the tailor has confirmed the order/final price
 * (`negotiationStatus === 'Awaiting Payment'` or `'Payment Completed'` with balance due).
 */
export function isOrderPayable(order) {
  if (!order) return false;
  const balance = Math.max(0, Number(order.price || 0) - Number(order.paidAmount || 0));
  if (balance <= 0) return false;
  if (!order.negotiationStatus) return true;
  return !['Pending Review', 'Under Discussion', 'Awaiting Customer Approval', 'Cancelled'].includes(
    order.negotiationStatus
  );
}
