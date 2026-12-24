import { z } from 'zod';
import type { NodeDefinitionDto } from '@flowmate/contracts';
import type { BuiltInNodeDefinition } from './types.js';

const anyObj = z.record(z.unknown());
const emptySchema = z.object({}).passthrough();

const webhookConfigSchema = z.object({
  pathLabel: z.string().trim().max(64).optional(),
  requireSignature: z.boolean().default(true),
});

const scheduleConfigSchema = z.object({
  cron: z.string().trim().min(5, 'Valid cron expression is required').max(120),
  timezone: z.string().trim().min(1).max(64).default('UTC'),
  missedRunPolicy: z.enum(['skip', 'run_once']).default('skip'),
});

const validateConfigSchema = z.object({
  requiredFields: z.array(z.string().trim().min(1)).default([]),
});

const transformConfigSchema = z.object({
  mappings: z.record(z.string()).default({}),
});

const conditionConfigSchema = z.object({
  left: z.string().trim().min(1, 'Left operand is required'),
  operator: z.enum(['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'contains', 'exists']).default('eq'),
  right: z.string().optional(),
});

const delayConfigSchema = z.object({
  delayMs: z.number().int().min(1000).max(86_400_000).default(5000),
});

const foreachConfigSchema = z.object({
  itemsPath: z.string().trim().min(1, 'itemsPath expression is required'),
  maxItems: z.number().int().min(1).max(500).default(100),
});

const httpConfigSchema = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).default('GET'),
  url: z.string().trim().min(1, 'Request URL is required'),
  headers: z.record(z.string()).default({}),
  body: anyObj.optional(),
  timeoutMs: z.number().int().min(1000).max(60_000).default(15_000),
});

const mongodbConfigSchema = z.object({
  collection: z.string().trim().min(1, 'Collection name is required').max(120),
  operation: z.enum(['findOne', 'insertOne', 'updateOne']).default('insertOne'),
  filter: anyObj.optional(),
  document: anyObj.optional(),
});

const gmailConfigSchema = z.object({
  to: z.string().trim().min(1, 'Recipient email is required'),
  subject: z.string().trim().min(1, 'Subject is required'),
  body: z.string().trim().min(1, 'Body is required'),
});

const slackConfigSchema = z.object({
  channel: z.string().trim().min(1, 'Slack channel is required'),
  text: z.string().trim().min(1, 'Message text is required'),
});

const githubConfigSchema = z.object({
  owner: z.string().trim().min(1, 'Repository owner is required'),
  repo: z.string().trim().min(1, 'Repository name is required'),
  title: z.string().trim().min(1, 'Issue title is required'),
  body: z.string().optional(),
});

const sheetsConfigSchema = z.object({
  spreadsheetId: z.string().trim().min(1, 'Spreadsheet ID is required'),
  range: z.string().trim().min(1, 'Range is required'),
  values: z.array(z.string()).default([]),
});

const notionConfigSchema = z.object({
  databaseId: z.string().trim().min(1, 'Notion database ID is required'),
  title: z.string().trim().min(1, 'Page title is required'),
  content: z.string().optional(),
});

const discordConfigSchema = z.object({
  content: z.string().trim().min(1, 'Discord message content is required').max(2000),
});

const approvalConfigSchema = z.object({
  prompt: z.string().trim().min(1, 'Approval prompt is required'),
  timeoutHours: z.number().int().min(1).max(720).default(24),
});

const IN_PORT = [{ id: 'in', label: 'In', direction: 'in' as const, multiple: true }];
const OUT_PORT = [{ id: 'out', label: 'Out', direction: 'out' as const, multiple: true }];

export const BUILT_IN_NODES: readonly BuiltInNodeDefinition[] = [
  // Triggers
  {
    type: 'manual',
    version: 1,
    name: 'Manual Trigger',
    description: 'Start a workflow manually from Studio or the REST API.',
    category: 'trigger',
    iconKey: 'manual',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: [],
    outputs: OUT_PORT,
    defaultConfig: {},
    configSchema: emptySchema,
    configJsonSchema: { type: 'object', properties: {} },
  },
  {
    type: 'webhook',
    version: 1,
    name: 'Webhook Trigger',
    description: 'Trigger via signed HTTP POST payload with replay protection.',
    category: 'trigger',
    iconKey: 'webhook',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: [],
    outputs: OUT_PORT,
    defaultConfig: { requireSignature: true },
    configSchema: webhookConfigSchema,
    configJsonSchema: {
      type: 'object',
      properties: {
        pathLabel: { type: 'string', title: 'Label' },
        requireSignature: { type: 'boolean', title: 'Require HMAC signature', default: true },
      },
    },
  },
  {
    type: 'schedule',
    version: 1,
    name: 'Schedule (Cron)',
    description: 'Trigger automatically on a recurring cron schedule.',
    category: 'trigger',
    iconKey: 'schedule',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: [],
    outputs: OUT_PORT,
    defaultConfig: { cron: '0 9 * * 1-5', timezone: 'UTC', missedRunPolicy: 'skip' },
    configSchema: scheduleConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['cron'],
      properties: {
        cron: { type: 'string', title: 'Cron Expression' },
        timezone: { type: 'string', title: 'IANA Timezone', default: 'UTC' },
        missedRunPolicy: { type: 'string', enum: ['skip', 'run_once'], default: 'skip' },
      },
    },
  },

  // Logic
  {
    type: 'validate',
    version: 1,
    name: 'Validate Data',
    description: 'Assert required payload fields before continuing.',
    category: 'logic',
    iconKey: 'validate',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { requiredFields: [] },
    configSchema: validateConfigSchema,
    configJsonSchema: {
      type: 'object',
      properties: {
        requiredFields: { type: 'array', items: { type: 'string' }, title: 'Required Fields' },
      },
    },
  },
  {
    type: 'transform',
    version: 1,
    name: 'Transform Fields',
    description: 'Map upstream fields into a normalized JSON output.',
    category: 'logic',
    iconKey: 'transform',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { mappings: {} },
    configSchema: transformConfigSchema,
    configJsonSchema: {
      type: 'object',
      properties: { mappings: { type: 'object', additionalProperties: { type: 'string' } } },
    },
  },
  {
    type: 'condition',
    version: 1,
    name: 'If / Condition',
    description: 'Branch execution along true or false output ports.',
    category: 'logic',
    iconKey: 'condition',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: IN_PORT,
    outputs: [
      { id: 'true', label: 'True', direction: 'out', multiple: true },
      { id: 'false', label: 'False', direction: 'out', multiple: true },
    ],
    defaultConfig: { left: '', operator: 'eq', right: '' },
    configSchema: conditionConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['left', 'operator'],
      properties: {
        left: { type: 'string', title: 'Left Value' },
        operator: {
          type: 'string',
          enum: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'contains', 'exists'],
        },
        right: { type: 'string', title: 'Right Value' },
      },
    },
  },
  {
    type: 'delay',
    version: 1,
    name: 'Delay',
    description: 'Pause execution durably for a configured duration.',
    category: 'logic',
    iconKey: 'delay',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { delayMs: 5000 },
    configSchema: delayConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['delayMs'],
      properties: { delayMs: { type: 'integer', minimum: 1000, maximum: 86_400_000 } },
    },
  },
  {
    type: 'foreach',
    version: 1,
    name: 'For Each Loop',
    description: 'Iterate deterministically over an array with bounded concurrency.',
    category: 'logic',
    iconKey: 'foreach',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: IN_PORT,
    outputs: [
      { id: 'loop_body', label: 'Loop Body', direction: 'out', multiple: true },
      { id: 'done', label: 'Done', direction: 'out', multiple: true },
    ],
    defaultConfig: { itemsPath: '', maxItems: 100 },
    configSchema: foreachConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['itemsPath'],
      properties: {
        itemsPath: { type: 'string', title: 'Array Expression' },
        maxItems: { type: 'integer', minimum: 1, maximum: 500, default: 100 },
      },
    },
  },
  {
    type: 'join',
    version: 1,
    name: 'Join Branches',
    description: 'Wait for incoming branches to merge into one step.',
    category: 'logic',
    iconKey: 'join',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: {},
    configSchema: emptySchema,
    configJsonSchema: { type: 'object', properties: {} },
  },

  // Actions
  {
    type: 'http',
    version: 1,
    name: 'HTTP Request',
    description: 'Send SSRF-protected outbound HTTP requests.',
    category: 'action',
    iconKey: 'http',
    sideEffectClass: 'non_idempotent',
    requiresCredential: false,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { method: 'GET', url: '', headers: {}, timeoutMs: 15_000 },
    configSchema: httpConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['method', 'url'],
      properties: {
        method: { type: 'string', enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
        url: { type: 'string', title: 'URL' },
        headers: { type: 'object', additionalProperties: { type: 'string' } },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: 60_000, default: 15_000 },
      },
    },
  },
  {
    type: 'mongodb',
    version: 1,
    name: 'MongoDB',
    description: 'Scoped CRUD operations on allowlisted collections.',
    category: 'action',
    iconKey: 'mongodb',
    sideEffectClass: 'idempotent',
    requiresCredential: true,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { collection: '', operation: 'insertOne' },
    configSchema: mongodbConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['collection', 'operation'],
      properties: {
        collection: { type: 'string', title: 'Collection' },
        operation: { type: 'string', enum: ['findOne', 'insertOne', 'updateOne'] },
      },
    },
  },
  {
    type: 'gmail',
    version: 1,
    name: 'Gmail',
    description: 'Send transactional email through a connected Gmail account.',
    category: 'action',
    iconKey: 'gmail',
    sideEffectClass: 'non_idempotent',
    requiresCredential: true,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { to: '', subject: '', body: '' },
    configSchema: gmailConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['to', 'subject', 'body'],
      properties: {
        to: { type: 'string', title: 'To' },
        subject: { type: 'string', title: 'Subject' },
        body: { type: 'string', title: 'Body' },
      },
    },
  },
  {
    type: 'slack',
    version: 1,
    name: 'Slack',
    description: 'Post formatted messages to a Slack channel.',
    category: 'action',
    iconKey: 'slack',
    sideEffectClass: 'non_idempotent',
    requiresCredential: true,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { channel: '', text: '' },
    configSchema: slackConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['channel', 'text'],
      properties: {
        channel: { type: 'string', title: 'Channel' },
        text: { type: 'string', title: 'Message' },
      },
    },
  },
  {
    type: 'github',
    version: 1,
    name: 'GitHub',
    description: 'Create GitHub issues in authorized repositories.',
    category: 'action',
    iconKey: 'github',
    sideEffectClass: 'non_idempotent',
    requiresCredential: true,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { owner: '', repo: '', title: '' },
    configSchema: githubConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['owner', 'repo', 'title'],
      properties: {
        owner: { type: 'string', title: 'Owner' },
        repo: { type: 'string', title: 'Repository' },
        title: { type: 'string', title: 'Issue Title' },
        body: { type: 'string', title: 'Issue Body' },
      },
    },
  },
  {
    type: 'google_sheets',
    version: 1,
    name: 'Google Sheets',
    description: 'Append rows to an authorized Google Spreadsheet.',
    category: 'action',
    iconKey: 'google_sheets',
    sideEffectClass: 'non_idempotent',
    requiresCredential: true,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { spreadsheetId: '', range: 'Sheet1!A1', values: [] },
    configSchema: sheetsConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['spreadsheetId', 'range'],
      properties: {
        spreadsheetId: { type: 'string', title: 'Spreadsheet ID' },
        range: { type: 'string', title: 'Range' },
        values: { type: 'array', items: { type: 'string' }, title: 'Values' },
      },
    },
  },
  {
    type: 'notion',
    version: 1,
    name: 'Notion',
    description: 'Create pages in a connected Notion database.',
    category: 'action',
    iconKey: 'notion',
    sideEffectClass: 'non_idempotent',
    requiresCredential: true,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { databaseId: '', title: '' },
    configSchema: notionConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['databaseId', 'title'],
      properties: {
        databaseId: { type: 'string', title: 'Database ID' },
        title: { type: 'string', title: 'Title' },
        content: { type: 'string', title: 'Content' },
      },
    },
  },
  {
    type: 'discord',
    version: 1,
    name: 'Discord',
    description: 'Send notifications via Discord webhook or bot credential.',
    category: 'action',
    iconKey: 'discord',
    sideEffectClass: 'non_idempotent',
    requiresCredential: true,
    inputs: IN_PORT,
    outputs: OUT_PORT,
    defaultConfig: { content: '' },
    configSchema: discordConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['content'],
      properties: { content: { type: 'string', title: 'Message Content', maxLength: 2000 } },
    },
  },

  // Approval / Wait
  {
    type: 'approval',
    version: 1,
    name: 'Human Approval',
    description: 'Pause execution until an approver clicks Approve or Reject.',
    category: 'approval',
    iconKey: 'approval',
    sideEffectClass: 'none',
    requiresCredential: false,
    inputs: IN_PORT,
    outputs: [
      { id: 'approved', label: 'Approved', direction: 'out', multiple: true },
      { id: 'rejected', label: 'Rejected', direction: 'out', multiple: true },
    ],
    defaultConfig: { prompt: 'Approve this workflow run?', timeoutHours: 24 },
    configSchema: approvalConfigSchema,
    configJsonSchema: {
      type: 'object',
      required: ['prompt'],
      properties: {
        prompt: { type: 'string', title: 'Approval Prompt' },
        timeoutHours: { type: 'integer', minimum: 1, maximum: 720, default: 24 },
      },
    },
  },
];

const NODE_MAP = new Map<string, BuiltInNodeDefinition>(BUILT_IN_NODES.map((n) => [n.type, n]));

export function getBuiltInNodeDefinition(type: string): BuiltInNodeDefinition | undefined {
  return NODE_MAP.get(type);
}

export function getBuiltInNodeRegistryMap(): ReadonlyMap<string, BuiltInNodeDefinition> {
  return NODE_MAP;
}

export function toNodeDefinitionDto(def: BuiltInNodeDefinition): NodeDefinitionDto {
  return {
    type: def.type,
    version: def.version,
    name: def.name,
    description: def.description,
    category: def.category,
    iconKey: def.iconKey,
    sideEffectClass: def.sideEffectClass,
    requiresCredential: def.requiresCredential,
    inputs: def.inputs,
    outputs: def.outputs,
    defaultConfig: def.defaultConfig,
    configJsonSchema: def.configJsonSchema,
  };
}

export function listNodeDefinitionDtos(): NodeDefinitionDto[] {
  return BUILT_IN_NODES.map(toNodeDefinitionDto);
}
