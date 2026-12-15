import { Db } from 'mongodb';
import type { PlanDocument } from './0002_seed_public_plans.js';

export const migration0003 = {
  id: '0003_update_yearly_plan_pricing',
  description: 'Store full annual billing totals in priceYearlyMinor and clean tier names',
  async up(db: Db): Promise<void> {
    const col = db.collection<PlanDocument>('plans');
    const now = new Date();

    const updates: Array<{
      code: PlanDocument['code'];
      name: string;
      priceMonthlyMinor: number;
      priceYearlyMinor: number;
    }> = [
      {
        code: 'free',
        name: 'Free',
        priceMonthlyMinor: 0,
        priceYearlyMinor: 0,
      },
      {
        code: 'pro',
        name: 'Pro',
        priceMonthlyMinor: 1900,
        priceYearlyMinor: 18000,
      },
      {
        code: 'team',
        name: 'Team',
        priceMonthlyMinor: 4900,
        priceYearlyMinor: 46800,
      },
    ];

    for (const item of updates) {
      await col.updateOne(
        { code: item.code },
        {
          $set: {
            name: item.name,
            priceMonthlyMinor: item.priceMonthlyMinor,
            priceYearlyMinor: item.priceYearlyMinor,
            updatedAt: now,
          },
        },
      );
    }
  },
};
