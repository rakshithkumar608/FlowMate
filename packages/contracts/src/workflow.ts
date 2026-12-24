import { z } from 'zod';
import { validationIssueSchema } from './node.js';

export const GRAPH_LIMITS = {
  maxNodes: 100,
  maxEdges: 200,
} as const;

export const workflowLifecycleSchema = z.enum(['draft', 'active', 'paused', 'archived']);
export type WorkflowLifecycle = z.infer<typeof workflowLifecycleSchema>;

export const triggerTypeSchema = z.enum(['manual', 'webhook', 'schedule']);
export type TriggerType = z.infer<typeof triggerTypeSchema>;

export const workflowNodeSchema = z.object({
  id: z.string().trim().min(1).max(64),
  type: z.string().trim().min(1).max(64),
  version: z.number().int().positive().default(1),
  label: z.string().trim().min(1).max(100),
  position: z.object({
    x: z.number().finite(),
    y: z.number().finite(),
  }),
  config: z.record(z.unknown()).default({}),
  credentialRef: z.string().trim().min(1).max(128).nullable().optional(),
  timeoutMs: z.number().int().min(1000).max(3_600_000).optional(),
  maxRetries: z.number().int().min(0).max(10).optional(),
});
export type WorkflowNode = z.infer<typeof workflowNodeSchema>;

export const workflowEdgeSchema = z.object({
  id: z.string().trim().min(1).max(64),
  source: z.string().trim().min(1).max(64),
  sourceHandle: z.string().trim().min(1).max(64).default('out'),
  target: z.string().trim().min(1).max(64),
  targetHandle: z.string().trim().min(1).max(64).default('in'),
});
export type WorkflowEdge = z.infer<typeof workflowEdgeSchema>;

export const workflowGraphSchema = z.object({
  nodes: z.array(workflowNodeSchema).max(GRAPH_LIMITS.maxNodes),
  edges: z.array(workflowEdgeSchema).max(GRAPH_LIMITS.maxEdges),
  viewport: z
    .object({
      x: z.number().finite(),
      y: z.number().finite(),
      zoom: z.number().positive().max(10),
    })
    .optional(),
});
export type WorkflowGraph = z.infer<typeof workflowGraphSchema>;

export const workflowSettingsSchema = z.object({
  timeoutMs: z.number().int().min(1000).max(3_600_000).default(300_000),
  maxRetries: z.number().int().min(0).max(10).default(3),
  retryDelayMs: z.number().int().min(0).max(300_000).default(10_000),
  stopOnFailure: z.boolean().default(false),
});
export type WorkflowSettings = z.infer<typeof workflowSettingsSchema>;

export const workflowVersionDtoSchema = z.object({
  id: z.string().min(1),
  workflowId: z.string().min(1),
  workspaceId: z.string().min(1),
  version: z.number().int().positive(),
  graph: workflowGraphSchema,
  checksum: z.string().min(1),
  publisherId: z.string().min(1),
  createdAt: z.string().datetime(),
});
export type WorkflowVersionDto = z.infer<typeof workflowVersionDtoSchema>;

export const workflowDtoSchema = z.object({
  id: z.string().min(1),
  workspaceId: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  lifecycle: workflowLifecycleSchema,
  triggerType: triggerTypeSchema.nullable(),
  draftGraph: workflowGraphSchema,
  revision: z.number().int().nonnegative(),
  activeVersionId: z.string().nullable(),
  latestVersion: z.number().int().nonnegative(),
  settings: workflowSettingsSchema,
  ownerId: z.string().min(1),
  lastRunAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkflowDto = z.infer<typeof workflowDtoSchema>;

export const workflowSummaryDtoSchema = z.object({
  id: z.string().min(1),
  workspaceId: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  lifecycle: workflowLifecycleSchema,
  triggerType: triggerTypeSchema.nullable(),
  nodeCount: z.number().int().nonnegative(),
  revision: z.number().int().nonnegative(),
  activeVersionId: z.string().nullable(),
  latestVersion: z.number().int().nonnegative(),
  lastRunAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkflowSummaryDto = z.infer<typeof workflowSummaryDtoSchema>;

export const workflowCountsSchema = z.object({
  all: z.number().int().nonnegative(),
  active: z.number().int().nonnegative(),
  draft: z.number().int().nonnegative(),
  paused: z.number().int().nonnegative(),
  archived: z.number().int().nonnegative(),
  successRatePct: z.number().min(0).max(100),
  failedRuns: z.number().int().nonnegative(),
});
export type WorkflowCountsDto = z.infer<typeof workflowCountsSchema>;

export const createWorkflowRequestSchema = z.object({
  name: z.string().trim().min(2, 'Workflow name must be at least 2 characters').max(100),
  description: z.string().trim().max(500).optional().default(''),
  initialTrigger: triggerTypeSchema.optional(),
});
export type CreateWorkflowRequest = z.infer<typeof createWorkflowRequestSchema>;

export const updateWorkflowMetaRequestSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  settings: workflowSettingsSchema.partial().optional(),
});
export type UpdateWorkflowMetaRequest = z.infer<typeof updateWorkflowMetaRequestSchema>;

export const draftSaveRequestSchema = z.object({
  expectedRevision: z.number().int().nonnegative(),
  graph: workflowGraphSchema,
});
export type DraftSaveRequest = z.infer<typeof draftSaveRequestSchema>;

export const validateWorkflowRequestSchema = z.object({
  graph: workflowGraphSchema.optional(),
});

export const publishWorkflowRequestSchema = z.object({
  expectedRevision: z.number().int().nonnegative(),
});
export type PublishWorkflowRequest = z.infer<typeof publishWorkflowRequestSchema>;

export const activateWorkflowRequestSchema = z.object({
  versionId: z.string().trim().min(1),
});
export type ActivateWorkflowRequest = z.infer<typeof activateWorkflowRequestSchema>;

export const workflowValidationResponseSchema = z.object({
  valid: z.boolean(),
  issues: z.array(validationIssueSchema),
  warnings: z.array(validationIssueSchema),
});
