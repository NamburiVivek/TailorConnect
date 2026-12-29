import { z } from 'zod';

export const createInventoryItemSchema = z.object({
  name: z.string().trim().min(1).max(160),
  category: z
    .enum(['Fabrics', 'Accessories', 'Trims & Embellishments', 'Packaging', 'Tools & Others'])
    .default('Fabrics'),
  unit: z.string().trim().min(1).max(30).default('meters'),
  quantity: z.coerce.number().min(0).default(0),
  reorderLevel: z.coerce.number().min(0).default(5),
  unitPrice: z.coerce.number().min(0).default(0),
  supplier: z.string().trim().max(120).optional().default(''),
  location: z.string().trim().max(80).optional().default('Main Studio Store'),
});

export const stockMovementSchema = z.object({
  mode: z.enum(['in', 'out', 'adjust', 'transfer']),
  deltaQty: z.coerce.number().min(0),
  reference: z.string().trim().max(240).optional().default(''),
  targetLocation: z.string().trim().max(80).optional().default('Cutting Floor'),
});

export const createReviewSchema = z.object({
  orderId: z.string().trim().min(1).max(120),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(1500),
  imageUrls: z.array(z.string().url()).max(4).optional().default([]),
});

export const moderateReviewSchema = z
  .object({
    status: z.enum(['Pending', 'Published', 'Hidden']).optional(),
    featured: z.boolean().optional(),
    reply: z.string().trim().max(1000).optional(),
  })
  .refine((o) => Object.keys(o).length > 0, { message: 'No review updates provided.' });

export const sendNotificationSchema = z.object({
  type: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(240),
  message: z.string().trim().max(1500).optional().default(''),
  recipient: z.string().trim().min(1).max(160),
  userId: z.string().trim().max(120).optional().default(''),
  toEmail: z.string().trim().email().or(z.literal('')).optional().default(''),
  channel: z.enum(['Email', 'WhatsApp', 'In-app']).default('Email'),
  scheduled: z.boolean().optional().default(false),
});

export const createAdminCustomerSchema = z.object({
  name: z.string().trim().min(1).max(140),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(30).optional().default(''),
  segment: z.enum(['New', 'Active', 'Repeat', 'VIP']).optional().default('New'),
  preferences: z.string().trim().max(300).optional().default(''),
});

export const shopSettingsSchema = z.object({
  shopName: z.string().trim().min(1).max(120),
  tagline: z.string().trim().max(120).optional().default('MADE TO MEASURE'),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().default(''),
  address: z.string().trim().max(240).optional().default(''),
  workingDays: z.string().trim().max(80).optional().default('Monday – Saturday'),
  workingHours: z.string().trim().max(80).optional().default('10:30 AM – 8:00 PM'),
  taxRate: z.coerce.number().min(0).max(50).optional().default(5),
  cancellationPolicy: z.string().trim().max(1000).optional().default(''),
  alterationPolicy: z.string().trim().max(1000).optional().default(''),
  showReviewsPublic: z.boolean().optional().default(true),
  showFabricStockPublic: z.boolean().optional().default(true),
  onlineAppointmentsEnabled: z.boolean().optional().default(true),
  razorpayEnabled: z.boolean().optional().default(true),
  resendEnabled: z.boolean().optional().default(true),
  whatsappEnabled: z.boolean().optional().default(false),
});
