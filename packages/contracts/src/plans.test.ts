import {describe, expect, it} from 'vitest';
import { formatMinorPrice, pplanCatalogItemSchema } from './plans.js';
describe('plans contract helpers', () => {
  it('formats integer minor currency units accurately', () => {
    expect(formatMinorPrice(0, 'USD')).toBe('$0');
    expect(formatMinorPrice(1900, 'USD')).toBe('$19');
    expect(formatMinorPrice(1950, 'USD')).toBe('$19.50');
    expect(formatMinorPrice(119900, 'INR')).toContain('1,199');
  });

  it('validates PlanCatalogDto structure', () => {
    const parsed = pplanCatalogItemSchema.safeParse({
      code: 'free',
      name: 'Free',
      description: 'Starter Plan',
      priceMonthlyMinor: 0,
      priceYearlyMinor: 0,
      currency: 'USD',
      isPricingFinalized: false,
      limits: {
        maxWorkflows: 5,
        maxMonthlyRuns: 100,
        maxMembers: 1,
        maxConcurrentRuns: 2,
        retentionDays: 14,
      },
      features: ['Visual Studio', 'Manual & weebhook runs'],
      sortOrder: 1,
    });
    expect(parsed.success).toBe(true);
  });
});
