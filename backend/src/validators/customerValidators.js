import { z } from 'zod';

export const measurementObjectSchema = z.object({
  unit: z.enum(['cm', 'in']).default('cm'),
  height: z.string().max(20).optional().default(''),
  weight: z.string().max(20).optional().default(''),
  chest: z.string().max(20).optional().default(''),
  waist: z.string().max(20).optional().default(''),
  hips: z.string().max(20).optional().default(''),
  shoulder: z.string().max(20).optional().default(''),
  sleeveLength: z.string().max(20).optional().default(''),
  neck: z.string().max(20).optional().default(''),
  notes: z.string().max(500).optional().default(''),
});

export const stylePreferencesSchema = z.object({
  styles: z.array(z.string().max(50)).max(20).default([]),
  garments: z.array(z.string().max(50)).max(20).default([]),
  fit: z.string().max(50).default('Regular Fit'),
  fabrics: z.array(z.string().max(50)).max(20).default([]),
  colours: z.array(z.string().max(50)).max(20).default([]),
});

export const notificationPrefsSchema = z.object({
  orderUpdates: z.boolean().optional(),
  appointmentReminders: z.boolean().optional(),
  paymentConfirmations: z.boolean().optional(),
  offersAndLaunches: z.boolean().optional(),
  tailoringTips: z.boolean().optional(),
  channels: z
    .object({
      email: z.boolean().optional(),
      browserPush: z.boolean().optional(),
      mobilePush: z.boolean().optional(),
    })
    .optional(),
  dndEnabled: z.boolean().optional(),
  dndStart: z.string().max(10).optional(),
  dndEnd: z.string().max(10).optional(),
});

function isValidOptionalPhone(val) {
  if (!val || !val.trim()) return true;
  const digits = val.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export const onboardCustomerSchema = z.object({
  name: z.string().trim().min(1, 'Full name is required').max(120),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine(isValidOptionalPhone, 'Please enter a valid contact number (10–15 digits).')
    .optional()
    .default(''),
  otpVerificationToken: z.string().trim().max(120).optional().default(''),
  measurements: measurementObjectSchema.nullable().optional().default(null),
  stylePreferences: stylePreferencesSchema.optional(),
});

export const updateCustomerProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    phone: z
      .string()
      .trim()
      .max(30)
      .refine(isValidOptionalPhone, 'Please enter a valid contact number (10–15 digits).')
      .optional(),
    dob: z.string().trim().max(20).optional(),
    avatarUrl: z.string().url().max(500).or(z.literal('')).optional(),
    avatarPublicId: z.string().max(200).optional(),
    stylePreferences: stylePreferencesSchema.partial().optional(),
    notificationPrefs: notificationPrefsSchema.optional(),
    favouriteDesignIds: z.array(z.string().min(1).max(80)).max(200).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one profile field must be provided.',
  });

export const toggleFavouriteParamsSchema = z.object({
  designId: z.string().trim().min(1).max(80),
});
