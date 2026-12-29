import { z } from 'zod';

export const createMeasurementSchema = z.object({
  unit: z.enum(['cm', 'in']).default('cm'),
  height: z.string().trim().max(20).optional().default(''),
  weight: z.string().trim().max(20).optional().default(''),
  chest: z.string().trim().max(20).optional().default(''),
  waist: z.string().trim().max(20).optional().default(''),
  hips: z.string().trim().max(20).optional().default(''),
  shoulder: z.string().trim().max(20).optional().default(''),
  sleeveLength: z.string().trim().max(20).optional().default(''),
  neck: z.string().trim().max(20).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
}).refine(
  (m) =>
    ['height', 'weight', 'chest', 'waist', 'hips', 'shoulder', 'sleeveLength', 'neck'].some(
      (k) => String(m[k] || '').length > 0
    ),
  { message: 'Please enter at least one body measurement value.' }
);

export const updateMeasurementSchema = z.object({
  unit: z.enum(['cm', 'in']).optional(),
  height: z.string().trim().max(20).optional(),
  weight: z.string().trim().max(20).optional(),
  chest: z.string().trim().max(20).optional(),
  waist: z.string().trim().max(20).optional(),
  hips: z.string().trim().max(20).optional(),
  shoulder: z.string().trim().max(20).optional(),
  sleeveLength: z.string().trim().max(20).optional(),
  neck: z.string().trim().max(20).optional(),
  notes: z.string().trim().max(500).optional(),
}).refine((obj) => Object.keys(obj).length > 0, {
  message: 'At least one measurement field is required.',
});

export const measurementIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(120),
});
