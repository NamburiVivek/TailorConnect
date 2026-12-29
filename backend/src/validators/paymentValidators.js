import { z } from 'zod';

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1, 'Coupon code is required').max(40),
  baseAmount: z.coerce.number().min(1),
});

export const createPaymentOrderSchema = z.object({
  orderId: z.string().trim().min(1, 'Order ID is required').max(120),
  amountMode: z.enum(['full', 'advance', 'custom']).default('full'),
  customAmount: z.coerce.number().min(1).optional(),
  couponCode: z.string().trim().max(40).optional().default(''),
  methodCategory: z.string().trim().max(60).optional().default('UPI'),
  methodDetail: z.string().trim().max(120).optional().default('Razorpay Checkout'),
});

export const verifyPaymentSchema = z.object({
  paymentRecordId: z.string().trim().min(1).max(120),
  razorpay_order_id: z.string().trim().min(1).max(120),
  razorpay_payment_id: z.string().trim().min(1).max(120),
  razorpay_signature: z.string().trim().min(1).max(256),
});

export const markFailedSchema = z.object({
  paymentRecordId: z.string().trim().min(1).max(120),
  reason: z.string().trim().max(240).optional().default('Payment cancelled or failed at gateway'),
});

export const createSavedMethodSchema = z
  .object({
    category: z.enum(['UPI', 'Card', 'Net Banking', 'Wallet']),
    label: z.string().trim().min(1).max(100),
    identifier: z.string().trim().min(2).max(100),
  })
  .refine(
    (data) => {
      // Never accept raw 13-19 digit PAN numbers or CVVs
      const digitsOnly = data.identifier.replace(/\D/g, '');
      if (data.category === 'Card' && digitsOnly.length > 4) {
        return false;
      }
      return true;
    },
    {
      message:
        'For security, never submit full card numbers or CVVs—enter only the last 4 digits or token handle.',
    }
  );

export const offlinePaymentSchema = z.object({
  orderId: z.string().trim().min(1).max(120),
  customerName: z.string().trim().max(140).optional().default(''),
  amount: z.coerce.number().positive('Amount must be positive'),
  type: z.enum(['Advance', 'Full', 'Balance', 'Refunds']).default('Advance'),
  method: z.string().trim().min(1).max(100).default('Studio Cash'),
});

export const paymentIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(120),
});
