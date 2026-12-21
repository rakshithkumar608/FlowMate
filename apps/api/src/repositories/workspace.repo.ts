import { ClientSession, Collection, Db, ObjectId } from "mongodb";
import type { WorkspaceSettings } from '@flowmate/contracts';

export interface WorkspaceDocument {
  _id: ObjectId;
  slug: string;
  name: string;
  ownerId: ObjectId;
  timezone: string;
  planId: ObjectId;
  settings: WorkspaceSettings;
  onboardingCompletedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PlanRecord {
  _id: ObjectId;
  code: 'free' | 'pro' | 'team';
  name: string;
  limits: {
    maxWorkflows: number;
    maxMonthlyRuns: number;
    maxMembers: number;
    maxConcurrentRuns: number;
    retentionDays: number;
  };
}

export class WorkspaceRepository {
  private readonly col: Collection<WorkspaceDocument>;
  private readonly plansCol: Collection<PlanRecord>;

  constructor(private readonly db: Db) {
    this.col = db.collection<WorkspaceDocument>('workspaces');
    this.plansCol = db.collection<PlanRecord>('plans');
  }

  findById(id: ObjectId, session?: ClientSession): Promise<WorkspaceDocument | null> {
    return this.col.findOne({ _id: id, deletedAt: null }, { session });
  }

  findBySlug(slug: string, session?: ClientSession): Promise<WorkspaceDocument | null> {
    return this.col.findOne({ slug: slug.trim().toLowerCase(), deletedAt: null }, { session });
  }

  findByIdOrSlug(wid: string, session?: ClientSession): Promise<WorkspaceDocument | null> {
    if (ObjectId.isValid(wid) && new ObjectId(wid).toHexString() === wid) {
      return this.findById(new ObjectId(wid), session);
    }
    return this.findBySlug(wid, session);
  }

  findByIds(ids: ObjectId[]): Promise<WorkspaceDocument[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.col.find({ _id: { $in: ids }, deletedAt: null }).toArray();
  }

  findPlanByCode(code: 'free' | 'pro' | 'team', session?: ClientSession): Promise<PlanRecord | null> {
    return this.plansCol.findOne({ code }, { session });
  }

  findPlanById(planId: ObjectId, session?: ClientSession): Promise<PlanRecord | null> {
    return this.plansCol.findOne({ _id: planId }, { session });
  }

  async create(
    input: {
      slug: string;
      name: string;
      ownerId: ObjectId;
      timezone: string;
      planId: ObjectId;
      settings: WorkspaceSettings;
    },
    session?: ClientSession,
  ): Promise<WorkspaceDocument> {
    const now = new Date();
    const doc: WorkspaceDocument = {
      _id: new ObjectId(),
      slug: input.slug,
      name: input.name,
      ownerId: input.ownerId,
      timezone: input.timezone,
      planId: input.planId,
      settings: input.settings,
      onboardingCompletedAt: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await this.col.insertOne(doc, { session });
    return doc;
  }

  async updateSettings(
    workspaceId: ObjectId,
    patch: {
      name?: string;
      slug?: string;
      timezone?: string;
      settings?: WorkspaceSettings;
      onboardingCompletedAt?: Date;
    },
    session?: ClientSession,
  ): Promise<WorkspaceDocument | null> {
    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.name !== undefined) update.name = patch.name;
    if (patch.slug !== undefined) update.slug = patch.slug;
    if (patch.timezone !== undefined) update.timezone = patch.timezone;
    if (patch.settings !== undefined) update.settings = patch.settings;
    if (patch.onboardingCompletedAt !== undefined) {
      update.onboardingCompletedAt = patch.onboardingCompletedAt;
    }

    return this.col.findOneAndUpdate(
      { _id: workspaceId, deletedAt: null },
      { $set: update },
      { returnDocument: 'after', session },
    );
  }

  async getUsageCounts(workspaceId: ObjectId): Promise<{
    workflowsUsed: number;
    monthlyRunsUsed: number;
    membersUsed: number;
  }> {
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);

    const [workflowsUsed, monthlyRunsUsed, membersUsed] = await Promise.all([
      this.db.collection('workflows').countDocuments({ workspaceId, deletedAt: null }),
      this.db
        .collection('executions')
        .countDocuments({ workspaceId, createdAt: { $gte: monthStart } }),
      this.db.collection('memberships').countDocuments({ workspaceId }),
    ]);

    return { workflowsUsed, monthlyRunsUsed, membersUsed };
  }
}