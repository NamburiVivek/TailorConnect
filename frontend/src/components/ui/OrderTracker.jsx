import { Check } from 'lucide-react';
import { CUSTOMER_TRACKING_STEPS, mapAdminStatusToCustomer } from '../../constants/tailoring';

/**
 * Customer 4-step tracking stepper (Confirmed -> Stitching -> Finishing -> Ready),
 * automatically derived from the 6-stage Admin production status and payment confirmation state.
 */
export function OrderTracker({ adminStatus = 'stitching', negotiationStatus = '' }) {
  const { stepIndex } = mapAdminStatusToCustomer(adminStatus, negotiationStatus);

  return (
    <div className="flex items-center w-full max-w-md">
      {CUSTOMER_TRACKING_STEPS.map((step, index) => {
        const isDone = stepIndex > index || stepIndex === CUSTOMER_TRACKING_STEPS.length - 1;
        const isActive = stepIndex === index && stepIndex < CUSTOMER_TRACKING_STEPS.length - 1;

        return (
          <div key={step} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors ${
                  isDone
                    ? 'border-bronze bg-bronze text-white'
                    : isActive
                      ? 'border-gold bg-gold-pale text-bronze ring-4 ring-gold/20'
                      : 'border-sand bg-white text-navy/40'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : index + 1}
              </div>
              <span
                className={`mt-1.5 text-[10px] sm:text-[11px] font-medium ${
                  isDone || isActive ? 'text-navy' : 'text-navy/45'
                }`}
              >
                {step}
              </span>
            </div>
            {index < CUSTOMER_TRACKING_STEPS.length - 1 ? (
              <div
                className={`mx-1 sm:mx-2 -mt-5 h-0.5 flex-1 ${
                  stepIndex > index ? 'bg-bronze' : 'bg-sand'
                }`}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
