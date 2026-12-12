import {z} from "zod";
import { createSuccessEnvelopeSchema } from "./api.js";

export const planCodeSchema = z.enum(['free', 'pro', 'team'])
export type PlanCode = z.infer<typeof planCodeSchema>;


export const planLimitsSchema = z.object({
  maxWorkflows: z.number().int().positive(),
  maxMonthlyRuns: z.number().int().positive(),
  maxMembers: z.number().int().positive(),
  maxConcurrentRuns: z.number().int().positive(),
  retentionDays: z.number().int().positive(),
});

export const pplanCatalogItemSchema = z.object({
  code: planCodeSchema,
  name: z.string().min(1),
  description: z.string().min(1),
  priceMonthlyMinor: z.number().int().nonnegative(),
  priceYearlyMinor: z.number().int().nonnegative(),
  currency: z.enum(['USD', 'INR']),
  isPricingFinalized: z.boolean(),
  limits: planLimitsSchema,
  features: z.array(z.string().min(1)),
  sortOrder: z.number().int().nonnegative(),
});

export type PlanCatalogDto = z.infer<typeof pplanCatalogItemSchema>;
export const publicPlansResponseSchema = createSuccessEnvelopeSchema(z.array(pplanCatalogItemSchema));


export function formatMinorPrice(amountMinor: number, currency: 'USD' | 'INR'): string {
  const major = amountMinor / 100;
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: Number.isInteger(major) ? 0 : 2,
  }).format(major);
}
