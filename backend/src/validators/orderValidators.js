import { z } from 'zod';

const referenceImageSchema = z.object({
  url: z.string().url().max(600),
  publicId: z.string().max(240).optional().default(''),
  name: z.string().max(160).optional().default('reference.jpg'),
});

export const createCustomerOrderSchema = z.object({
  garmentName: z.string().trim().min(1, 'Garment name is required').max(180),
  category: z.string().trim().min(1).max(120),
  designId: z.string().trim().max(120).optional().default(''),
  designTitle: z.string().trim().max(180).optional().default(''),
  fabric: z.string().trim().max(140).optional().default(''),
  fabricId: z.string().trim().max(120).optional().default(''),
  fit: z.string().trim().max(60).optional().default('Regular Fit'),
  occasion: z.string().trim().max(80).optional().default('Formal'),
  deliveryDate: z.string().trim().max(80).optional().default('Within 14 Days'),
  estimatedPrice: z.coerce.number().min(0).optional().default(0),
  measurementDate: z.string().trim().max(80).optional().default('Pending Studio Measurement'),
  measurementsSnapshot: z.record(z.string(), z.string().max(60)).optional().default({}),
  customizations: z.record(z.string(), z.any()).optional().default({}),
  referenceImages: z.array(referenceImageSchema).max(5).optional().default([]),
  notes: z.string().trim().max(1500).optional().default(''),
});

export const createWalkInOrderSchema = z.object({
  customerId: z.string().trim().max(120).optional().default('WALK-IN'),
  customerName: z.string().trim().min(1).max(140),
  customerEmail: z.string().trim().email().or(z.literal('')).optional().default(''),
  customerPhone: z.string().trim().max(30).optional().default(''),
  garment: z.string().trim().min(1).max(180),
  category: z.string().trim().min(1).max(120),
  fabric: z.string().trim().max(140).optional().default('Super 120s Wool'),
  amount: z.coerce.number().min(0),
  dueDate: z.string().trim().max(40).optional().default(''),
  priority: z.enum(['Normal', 'High', 'Urgent']).optional().default('Normal'),
  isWalkIn: z.boolean().optional().default(true),
  internalNotes: z.string().trim().max(1500).optional().default(''),
  measurements: z.record(z.string(), z.string().max(60)).optional().default({}),
});

export const orderMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message cannot be empty').max(1500),
  isAlteration: z.boolean().optional().default(false),
});

export const updateAdminOrderSchema = z
  .object({
    status: z
      .enum(['pending', 'cutting', 'stitching', 'finishing', 'quality_check', 'completed', 'cancelled'])
      .optional(),
    negotiationStatus: z
      .enum([
        'Pending Review',
        'Under Discussion',
        'Quotation Sent',
        'Awaiting Customer Approval',
        'Awaiting Payment',
        'Payment Completed',
        'In Production',
        'Ready for Delivery',
        'Delivered',
        'Cancelled',
      ])
      .optional(),
    priority: z.enum(['Normal', 'High', 'Urgent']).optional(),
    dueDate: z.string().trim().max(40).optional(),
    agreedTotal: z.coerce.number().min(0).optional(),
    confirmOrder: z.boolean().optional(),
    internalNotes: z.string().trim().max(2000).optional(),
    qcChecklist: z.record(z.string(), z.boolean()).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one order field must be provided.',
  });

export const bulkAdvanceSchema = z.object({
  orderIds: z.array(z.string().trim().min(1)).min(1).max(50),
});

export const orderIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(120),
});

export const createQuotationRequestSchema = z.object({
  orderId: z.string().trim().max(120).optional().default(''),
  garment: z.string().trim().min(1).max(180),
  category: z.string().trim().max(120).optional().default(''),
  fabric: z.string().trim().max(140).optional().default(''),
  deliveryDate: z.string().trim().max(80).optional().default('Within 14 Days'),
  basePrice: z.coerce.number().min(0).optional().default(0),
  fabricRate: z.coerce.number().min(0).optional().default(0),
  notes: z.string().trim().max(1500).optional().default(''),
  referenceImages: z.array(referenceImageSchema).max(5).optional().default([]),
});

export const updateQuotationSchema = z
  .object({
    items: z
      .array(
        z.object({
          label: z.string().trim().min(1).max(160),
          qty: z.coerce.number().min(0),
          unitPrice: z.coerce.number().min(0),
        })
      )
      .min(1)
      .max(40)
      .optional(),
    discount: z.coerce.number().min(0).optional(),
    taxRate: z.coerce.number().min(0).max(50).optional(),
    advancePercent: z.coerce.number().min(0).max(100).optional(),
    status: z.enum(['Requests', 'Sent', 'Accepted', 'Rejected', 'Expired']).optional(),
    notes: z.string().trim().max(1500).optional(),
    validUntil: z.string().trim().max(40).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one quotation field is required.',
  });

export const respondQuotationSchema = z.object({
  decision: z.enum(['Accepted', 'Rejected']),
  note: z.string().trim().max(500).optional().default(''),
});

export const quotationIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(120),
});
