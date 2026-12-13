import { Db } from "mongodb";
import { PlanCatalogDto, planCatalogItemSchema } from '@flowmate/contracts';

export class PlansService {
  constructor(private readonly db: Db) {}


  async listPublicPlans(): Promise<PlanCatalogDto[]> {
    const docs = await this.db
    .collection('plans')
    .find({isPublic: true})
    .sort({sortOrder: 1})
    .toArray();

    return docs.map((doc) =>
      planCatalogItemSchema.parse({
        code: doc.code,
        name: doc.name,
        description: doc.description,
        priceMonthlyMinor: doc.priceMonthlyMinor,
        priceYearlyMinor: doc.priceYearlyMinor,
        currency: doc.currency,
        isPricingFinalized: doc.isPricingFinalized,
        limits: doc.limits,
        features: doc.features,
        sortOrder: doc.sortOrder,
      }),
    );
  }
}
