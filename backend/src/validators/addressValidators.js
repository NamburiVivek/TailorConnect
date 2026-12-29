import { z } from 'zod';

export const createAddressSchema = z.object({
  label: z.string().trim().min(1, 'Address label is required').max(60),
  recipient: z.string().trim().min(1, 'Recipient name is required').max(120),
  phone: z.string().trim().max(30).optional().default(''),
  line1: z.string().trim().min(3, 'Street address is required').max(240),
  city: z.string().trim().min(1, 'City is required').max(80),
  state: z.string().trim().max(80).optional().default(''),
  pincode: z.string().trim().min(3, 'PIN code is required').max(20),
  isDefaultDelivery: z.boolean().optional().default(false),
  isDefaultBilling: z.boolean().optional().default(false),
});

export const updateAddressSchema = createAddressSchema.partial().refine(
  (obj) => Object.keys(obj).length > 0,
  { message: 'At least one field is required to update an address.' }
);

export const addressIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(120),
});
