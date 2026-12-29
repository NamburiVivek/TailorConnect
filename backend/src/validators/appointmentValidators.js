import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const slotsQuerySchema = z.object({
  date: z.string().regex(isoDateRegex, 'Date must be in YYYY-MM-DD format'),
});

export const createAppointmentSchema = z.object({
  type: z.string().trim().min(1, 'Appointment type is required').max(120),
  date: z.string().regex(isoDateRegex, 'Date must be in YYYY-MM-DD format'),
  time: z.string().trim().min(1, 'Time slot is required').max(40),
  orderId: z.string().trim().max(120).optional().default(''),
  relatedOrder: z.string().trim().max(200).optional().default('New Custom Garment'),
  notes: z.string().trim().max(1500).optional().default(''),
  customerName: z.string().trim().max(140).optional().default(''),
  userId: z.string().trim().max(120).optional().default(''),
});

export const updateAppointmentSchema = z
  .object({
    status: z
      .enum([
        'Pending Confirmation',
        'Confirmed',
        'Upcoming',
        'Completed',
        'No-Show',
        'Cancelled',
      ])
      .optional(),
    date: z.string().regex(isoDateRegex, 'Date must be in YYYY-MM-DD format').optional(),
    time: z.string().trim().min(1).max(40).optional(),
    notes: z.string().trim().max(1500).optional(),
    internalNotes: z.string().trim().max(1500).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one appointment field must be provided.',
  });

export const updateAvailabilitySchema = z.object({
  workingDays: z.array(z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])).min(1),
  startTime: z.string().trim().min(1).max(30),
  endTime: z.string().trim().min(1).max(30),
  slotDurationMins: z.coerce.number().int().min(15).max(180),
  breakWindow: z.string().trim().max(60).optional().default('01:30 PM – 02:30 PM'),
  maxPerSlot: z.coerce.number().int().min(1).max(20),
  holidays: z.array(z.string().regex(isoDateRegex)).max(120).default([]),
});

export const appointmentIdParamsSchema = z.object({
  id: z.string().trim().min(1).max(120),
});
