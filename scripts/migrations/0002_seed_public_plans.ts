import { Db } from 'mongodb';

export interface PlanDocument {
  code: 'free' | 'pro' | 'team';
  name: string;
  description: string;
  priceMonthlyMinor: number;
  priceYearlyMinor: number;
  currency: 'USD' | 'INR';
  isPricingFinalized: boolean;
  limits: {
    maxWorkflows: number;
    maxMonthlyRuns: number;
    maxMembers: number;
    maxConcurrentRuns: number;
    retentionDays: number;
  };
  features: string[];
  isPublic: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const INITIAL_PLANS: Array<Omit<PlanDocument, 'createdAt' | 'updatedAt'>> = [
  {
    code: 'free',
    name: 'Free',
    description: 'For evaluating deterministic workflows and core reliability.',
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
    features: [
      'Up to 5 workflows',
      '100 monthly executions',
      'Core triggers, HTTP & MongoDB nodes',
      'Execution timeline & redacted logs',
    ],
    isPublic: true,
    sortOrder: 1,
  },
  {
    code: 'pro',
    name: 'Pro (Preview)',
    description: 'Configurable tier for developers and growing operations.',
    priceMonthlyMinor: 1900,
    priceYearlyMinor: 1500,
    currency: 'USD',
    isPricingFinalized: false,
    limits: {
      maxWorkflows: 50,
      maxMonthlyRuns: 10000,
      maxMembers: 5,
      maxConcurrentRuns: 10,
      retentionDays: 30,
    },
    features: [
      'Up to 50 workflows',
      '10,000 monthly executions',
      'All core & OAuth provider integrations',
      'Checkpoint recovery & simulation sandbox',
    ],
    isPublic: true,
    sortOrder: 2,
  },
  {
    code: 'team',
    name: 'Team (Preview)',
    description: 'Configurable tier for multi-user workspaces with approvals & RBAC.',
    priceMonthlyMinor: 4900,
    priceYearlyMinor: 3900,
    currency: 'USD',
    isPricingFinalized: false,
    limits: {
      maxWorkflows: 200,
      maxMonthlyRuns: 50000,
      maxMembers: 10,
      maxConcurrentRuns: 25,
      retentionDays: 90,
    },
    features: [
      'Up to 200 workflows',
      '50,000 monthly executions',
      'Up to 10 workspace members with RBAC',
      'Human approvals, audit logs & custom nodes',
    ],
    isPublic: true,
    sortOrder: 3,
  },
];

export const migration0002 = {
  id: '0002_seed_public_plans',
  description: 'Create plans collection indexes and seed initial configurable plans',
  async up(db: Db): Promise<void> {
    const existing = await db.listCollections({ name: 'plans' }).toArray();
    if (existing.length === 0) {
      await db.createCollection('plans');
    }

    const col = db.collection<PlanDocument>('plans');
    await col.createIndex({ code: 1 }, { unique: true });
    await col.createIndex({ isPublic: 1, sortOrder: 1 });

    const now = new Date();
    for (const plan of INITIAL_PLANS) {
      await col.updateOne(
        { code: plan.code },
        {
          $setOnInsert: {
            ...plan,
            createdAt: now,
            updatedAt: now,
          },
        },
        { upsert: true },
      );
    }
  },
};
