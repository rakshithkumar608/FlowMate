import z from "zod";
import { capabilitySchema, roleSchema } from "./rbac.js";
import { normalizedEmailSchema } from "./auth.js";

export const RESERVED_WORKSPACE_SLUGS = new Set([
  'admin',
  'api',
  'auth',
  'docs',
  'features',
  'invitations',
  'login',
  'onboarding',
  'pricing',
  'register',
  'settings',
  'status',
  'w',
]);

export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{2,48}[a-z0-9]$/;

export const workspaceSlugSchema = z
.string()
.trim()
.toLowerCase()
.regex(
  SLUG_REGEX,
  'Slug must be 4-50 characters, lowercase letters, numbers, or hyphens, starting and ending with a letter or number',
)
.refine((slug) => !RESERVED_WORKSPACE_SLUGS.has(slug), {
  message: 'This workspace slug is reserved',
});

export const workspaceSettingsSchema = z.object({
  defaultTimeoutMs: z.number().int().min(1000).max(3_600_000).default(300_000),
  defaultMaxRetries: z.number().int().min(0).max(10).default(3),
  defaultRetryDelayMs: z.number().int().min(0).max(300_000).default(10_000),
  autoEnableNewWorkflows: z.boolean().default(false),
  saveExecutionLogs: z.boolean().default(true),
  stopOnWorkflowFailure: z.boolean().default(false),
  timeSavedMinutesPerRun: z.number().int().min(0).max(1440).optional(),
});
export type WorkspaceSettings = z.infer<typeof workspaceSettingsSchema>;

export const workspaceUsageSchema = z.object({
  workflowsUsed: z.number().int().nonnegative(),
  workflowsLimit: z.number().int().positive(),
  monthlyRunsUsed: z.number().int().nonnegative(),
  monthlyRunsLimit: z.number().int().positive(),
  membersUsed: z.number().int().nonnegative(),
  membersLimit: z.number().int().positive(),
  planCode: z.enum(['free', 'pro', 'team']),
  planName: z.string(),
});
export type WorkspaceUsageDto = z.infer<typeof workspaceUsageSchema>;

export const workspaceSummarySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  role: roleSchema,
  planCode: z.enum(['free', 'pro', 'team']),
  planName: z.string(),
  memberCount: z.number().int().nonnegative(),
  onboardingCompletedAt: z.string().datetime().nullable(),
});
export type WorkspaceSummaryDto = z.infer<typeof workspaceSummarySchema>;

export const workspaceDtoSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  ownerId: z.string().min(1),
  timezone: z.string().min(1),
  settings: workspaceSettingsSchema,
  role: roleSchema,
  capabilities: z.array(z.string()),
  usage: workspaceUsageSchema,
  onboardingCompletedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type WorkspaceDto = z.infer<typeof workspaceDtoSchema>;

export const createWorkspaceRequestSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name must be at least 2 characters').max(80),
  slug: workspaceSlugSchema,
  timezone: z.string().trim().min(1).max(64).optional().default('UTC'),
});
export type CreateWorkspaceRequest = z.infer<typeof createWorkspaceRequestSchema>;

export const updateWorkspaceSettingsRequestSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  slug: workspaceSlugSchema.optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
  onboardingCompleted: z.boolean().optional(),
  settings: workspaceSettingsSchema.partial().optional(),
});
export type UpdateWorkspaceSettingsRequest = z.infer<typeof updateWorkspaceSettingsRequestSchema>;

export const membershipDtoSchema = z.object({
  id: z.string().min(1),
  workspaceId: z.string().min(1),
  userId: z.string().min(1),
  name: z.string(),
  email: z.string().email(),
  avatarUrl: z.string().url().nullable(),
  role: roleSchema,
  capabilities: z.array(z.string()),
  lastActiveAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});
export type MembershipDto = z.infer<typeof membershipDtoSchema>;

export const updateMembershipRequestSchema = z.object({
  role: roleSchema.optional(),
  capabilities: z.array(capabilitySchema).optional(),
});
export type UpdateMembershipRequest = z.infer<typeof updateMembershipRequestSchema>;

export const invitationStatusSchema = z.enum(['pending', 'accepted', 'revoked']);
export type InvitationStatus = z.infer<typeof invitationStatusSchema>;

export const invitationDtoSchema = z.object({
  id: z.string().min(1),
  workspaceId: z.string().min(1),
  email: z.string().email(),
  role: roleSchema,
  status: invitationStatusSchema,
  invitedBy: z.string().min(1),
  expiresAt: z.string().datetime(),
  createdAt: z.string().datetime(),
});
export type InvitationDto = z.infer<typeof invitationDtoSchema>;

export const createInvitationRequestSchema = z.object({
  email: normalizedEmailSchema,
  role: z.enum(['admin', 'editor', 'viewer']),
});
export type CreateInvitationRequest = z.infer<typeof createInvitationRequestSchema>;

export const acceptInvitationRequestSchema = z.object({
  token: z.string().trim().min(24, 'Invalid invitation token').max(256),
});
export type AcceptInvitationRequest = z.infer<typeof acceptInvitationRequestSchema>;

export const notificationDtoSchema = z.object({
  id: z.string().min(1),
  workspaceId: z.string().min(1),
  type: z.string(),
  title: z.string(),
  body: z.string(),
  targetUrl: z.string(),
  readAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type NotificationDto = z.infer<typeof notificationDtoSchema>;

export const updateNotificationRequestSchema = z.object({
  read: z.literal(true),
});

export const searchResultItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string(),
  href: z.string(),
});
export const searchResultsSchema = z.object({
  workflows: z.array(searchResultItemSchema),
  executions: z.array(searchResultItemSchema),
  templates: z.array(searchResultItemSchema),
});
export type SearchResultsDto = z.infer<typeof searchResultsSchema>;