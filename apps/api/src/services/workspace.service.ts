import type { MongoClient, ObjectId } from 'mongodb';
import type {
  CreateWorkspaceRequest,
  UpdateWorkspaceSettingsRequest,
  WorkspaceDto,
  WorkspaceSettings,
  WorkspaceSummaryDto,
} from '@flowmate/contracts';
import { AppError } from '../middleware/errorHandler.js';
import { AuditRepository } from '../repositories/audit.repo.js';
import { MembershipDocument, MembershipRepository } from '../repositories/membership.repo.js';
import { WorkspaceDocument, WorkspaceRepository } from '../repositories/workspace.repo.js';

const DEFAULT_SETTINGS: WorkspaceSettings = {
  defaultTimeoutMs: 300_000,
  defaultMaxRetries: 3,
  defaultRetryDelayMs: 10_000,
  autoEnableNewWorkflows: false,
  saveExecutionLogs: true,
  stopOnWorkflowFailure: false,
};

export class WorkspaceService {
  constructor(
    private readonly mongoClient: MongoClient,
    private readonly workspaceRepo: WorkspaceRepository,
    private readonly membershipRepo: MembershipRepository,
    private readonly auditRepo: AuditRepository,
  ) { }

  async isSlugAvailable(slug: string): Promise<boolean> {
    const existing = await this.workspaceRepo.findBySlug(slug);
    return existing === null;
  }

  async listForUser(userId: ObjectId): Promise<WorkspaceSummaryDto[]> {
    const memberships = await this.membershipRepo.listByUser(userId);
    if (memberships.length === 0) return [];

    const wsIds = memberships.map((m) => m.workspaceId);
    const workspaces = await this.workspaceRepo.findByIds(wsIds);
    const wsMap = new Map(workspaces.map((w) => [w._id.toHexString(), w]));

    const summaries: WorkspaceSummaryDto[] = [];
    for (const membership of memberships) {
      const ws = wsMap.get(membership.workspaceId.toHexString());
      if (!ws) continue;
      const [plan, memberCount] = await Promise.all([
        this.workspaceRepo.findPlanById(ws.planId),
        this.membershipRepo.countByWorkspace(ws._id),
      ]);
      summaries.push({
        id: ws._id.toHexString(),
        slug: ws.slug,
        name: ws.name,
        role: membership.role,
        planCode: plan?.code ?? 'free',
        planName: plan?.name ?? 'Free',
        memberCount,
        onboardingCompletedAt: ws.onboardingCompletedAt
          ? ws.onboardingCompletedAt.toISOString()
          : null,
      });
    }
    return summaries;
  }

  async createWorkspace(userId: ObjectId, input: CreateWorkspaceRequest): Promise<WorkspaceDto> {
    const existing = await this.workspaceRepo.findBySlug(input.slug);
    if (existing) {
      throw new AppError(409, 'SLUG_TAKEN', 'This workspace slug is already in use.');
    }

    const freePlan = await this.workspaceRepo.findPlanByCode('free');
    if (!freePlan) {
      throw new AppError(
        500,
        'PLAN_CONFIG_MISSING',
        'Default Free plan is missing. Run pnpm db:migrate.',
      );
    }

    const session = this.mongoClient.startSession();
    let workspace!: WorkspaceDocument;
    let membership!: MembershipDocument;

    try {
      await session.withTransaction(async () => {
        workspace = await this.workspaceRepo.create(
          {
            slug: input.slug,
            name: input.name,
            ownerId: userId,
            timezone: input.timezone,
            planId: freePlan._id,
            settings: DEFAULT_SETTINGS,
          },
          session,
        );

        membership = await this.membershipRepo.create(
          {
            workspaceId: workspace._id,
            userId,
            role: 'owner',
            capabilities: ['approval:decide'],
          },
          session,
        );

        await this.auditRepo.record(
          {
            workspaceId: workspace._id,
            actorId: userId,
            action: 'workspace.created',
            targetType: 'workspace',
            targetId: workspace._id.toHexString(),
            metadata: { slug: workspace.slug },
          },
          session,
        );
      });
    } catch (err: unknown) {
      if ((err as { code?: number })?.code === 11000) {
        throw new AppError(409, 'SLUG_TAKEN', 'This workspace slug is already in use.');
      }
      throw err;
    } finally {
      await session.endSession();
    }

    return this.toWorkspaceDto(workspace, membership);
  }

  async toWorkspaceDto(
    workspace: WorkspaceDocument,
    membership: MembershipDocument,
  ): Promise<WorkspaceDto> {
    const [plan, counts] = await Promise.all([
      this.workspaceRepo.findPlanById(workspace.planId),
      this.workspaceRepo.getUsageCounts(workspace._id),
    ]);

    return {
      id: workspace._id.toHexString(),
      slug: workspace.slug,
      name: workspace.name,
      ownerId: workspace.ownerId.toHexString(),
      timezone: workspace.timezone,
      settings: workspace.settings,
      role: membership.role,
      capabilities: membership.capabilities,
      usage: {
        workflowsUsed: counts.workflowsUsed,
        workflowsLimit: plan?.limits.maxWorkflows ?? 5,
        monthlyRunsUsed: counts.monthlyRunsUsed,
        monthlyRunsLimit: plan?.limits.maxMonthlyRuns ?? 100,
        membersUsed: counts.membersUsed,
        membersLimit: plan?.limits.maxMembers ?? 1,
        planCode: plan?.code ?? 'free',
        planName: plan?.name ?? 'Free',
      },
      onboardingCompletedAt: workspace.onboardingCompletedAt
        ? workspace.onboardingCompletedAt.toISOString()
        : null,
      createdAt: workspace.createdAt.toISOString(),
      updatedAt: workspace.updatedAt.toISOString(),
    };
  }

  async updateSettings(
    workspace: WorkspaceDocument,
    membership: MembershipDocument,
    actorId: ObjectId,
    input: UpdateWorkspaceSettingsRequest,
  ): Promise<WorkspaceDto> {
    if (input.slug && input.slug !== workspace.slug) {
      const taken = await this.workspaceRepo.findBySlug(input.slug);
      if (taken) {
        throw new AppError(409, 'SLUG_TAKEN', 'This workspace slug is already in use.');
      }
    }

    const mergedSettings = input.settings
      ? { ...workspace.settings, ...input.settings }
      : undefined;

    const updated = await this.workspaceRepo.updateSettings(workspace._id, {
      name: input.name,
      slug: input.slug,
      timezone: input.timezone,
      settings: mergedSettings,
      onboardingCompletedAt: input.onboardingCompleted ? new Date() : undefined,
    });

    if (!updated) {
      throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found.');
    }

    await this.auditRepo.record({
      workspaceId: workspace._id,
      actorId,
      action: 'workspace.settings_updated',
      targetType: 'workspace',
      targetId: workspace._id.toHexString(),
      metadata: { changedFields: Object.keys(input) },
    });

    return this.toWorkspaceDto(updated, membership);
  }
}
