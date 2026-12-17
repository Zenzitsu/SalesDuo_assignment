import { z } from 'zod';
import { AppError } from '../utils/AppError.js';

export const ASIN_REGEX = /^[A-Z0-9]{10}$/;
export const MARKETPLACES = ['amazon.com', 'amazon.in'];

const manualInputSchema = z.object({
  title: z.string().trim().min(3, 'Manual title must be at least 3 characters.'),
  bullets: z.array(z.string().trim()).max(10).optional().default([]),
  description: z.string().trim().nullable().optional(),
  brand: z.string().trim().nullable().optional(),
  category: z.string().trim().nullable().optional(),
});

export const createOptimizationSchema = z.object({
  asin: z
    .string({ required_error: 'ASIN is required.' })
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => ASIN_REGEX.test(v), {
      message: 'ASIN must be exactly 10 alphanumeric characters (A–Z, 0–9).',
    }),
  marketplace: z.enum(['amazon.com', 'amazon.in']).default('amazon.com'),
  manualInput: manualInputSchema.optional(),
});

export const runIdParamSchema = z.object({
  id: z.coerce.number().int().positive('Run ID must be a positive integer.'),
});

export const asinParamSchema = z.object({
  asin: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => ASIN_REGEX.test(v), {
      message: 'ASIN must be exactly 10 alphanumeric characters (A–Z, 0–9).',
    }),
});

export const marketplaceQuerySchema = z.object({
  marketplace: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === '' ? undefined : v))
    .refine((v) => v === undefined || MARKETPLACES.includes(v), {
      message: 'Marketplace must be amazon.com or amazon.in.',
    }),
});

export function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.issues.map((i) => i.message).join(' ');
      return next(new AppError('INVALID_ASIN', message, 400, false));
    }
    req.validatedBody = parsed.data;
    return next();
  };
}

export function validateParams(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.params);
    if (!parsed.success) {
      const message = parsed.error.issues.map((i) => i.message).join(' ');
      return next(new AppError('INVALID_ASIN', message, 400, false));
    }
    req.validatedParams = parsed.data;
    return next();
  };
}

export function validateQuery(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.query);
    if (!parsed.success) {
      const message = parsed.error.issues.map((i) => i.message).join(' ');
      return next(new AppError('INVALID_ASIN', message, 400, false));
    }
    req.validatedQuery = parsed.data;
    return next();
  };
}
