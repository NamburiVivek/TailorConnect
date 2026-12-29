import { z } from 'zod';

export const createCategorySchema = z.object({
  id: z.string().trim().min(2).max(60).optional(),
  name: z.string().trim().min(1).max(120),
  audience: z.string().trim().max(60).default('Unisex'),
  categoryTag: z.string().trim().max(80).default('Bespoke'),
  startingPrice: z.coerce.number().min(0).default(0),
  stitchingDays: z.string().trim().max(60).default('7–10 days'),
  description: z.string().trim().max(1000).default(''),
  fabrics: z.array(z.string().max(120)).max(20).default([]),
  customisations: z.array(z.string().max(120)).max(20).default([]),
  swatch: z.string().trim().max(120).default('from-[#071D2E] via-[#123650] to-[#00131E]'),
  imageUrl: z.string().url().max(500).or(z.literal('')).optional().default(''),
  active: z.boolean().optional().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createProductSchema = z.object({
  title: z.string().trim().min(1, 'Design title is required').max(160),
  category: z.string().trim().min(1).max(120),
  audience: z.string().trim().max(60).default('Unisex'),
  occasion: z.string().trim().max(60).default('Custom'),
  fabric: z.string().trim().max(120).default(''),
  colour: z.string().trim().max(80).default('Midnight Navy'),
  price: z.coerce.number().min(0),
  days: z.string().trim().max(60).default('10 Days'),
  details: z.string().trim().max(1500).default(''),
  sizes: z.array(z.string().max(20)).max(20).default(['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom']),
  customisationOptions: z.array(z.string().max(120)).max(30).default([]),
  linkedFabrics: z.array(z.string().max(120)).max(30).default([]),
  imageUrl: z.string().url().max(500).or(z.literal('')).optional().default(''),
  imagePublicId: z.string().max(200).optional().default(''),
  swatch: z.string().trim().max(120).default('from-[#071D2E] via-[#123650] to-[#00131E]'),
  status: z.enum(['Active', 'Draft', 'Inactive']).default('Active'),
});

export const updateProductSchema = createProductSchema.partial();

export const createFabricSchema = z.object({
  name: z.string().trim().min(1, 'Fabric name is required').max(160),
  material: z.string().trim().min(1).max(80),
  origin: z.string().trim().max(120).default('Curated Mill'),
  pricePerMeter: z.coerce.number().min(0),
  weight: z.string().trim().max(80).default('150 GSM'),
  availability: z.enum(['In Stock', 'Limited', 'Out of Stock']).default('In Stock'),
  colours: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(60),
        hex: z.string().trim().min(4).max(20),
      })
    )
    .max(20)
    .default([{ name: 'Midnight Navy', hex: '#0C2338' }]),
  compatibleGarments: z.array(z.string().max(120)).max(20).default([]),
  care: z.string().trim().max(240).default('Dry clean recommended'),
  imageUrl: z.string().url().max(500).or(z.literal('')).optional().default(''),
  imagePublicId: z.string().max(200).optional().default(''),
});

export const updateFabricSchema = createFabricSchema.partial();

export const createEnquirySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').max(160),
  phone: z.string().trim().max(30).optional().default(''),
  message: z.string().trim().min(3, 'Message is required').max(2000),
});

export const idParamsSchema = z.object({
  id: z.string().trim().min(1).max(120),
});
