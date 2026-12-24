import { z } from 'zod';
import { nodeCategorySchema } from './capabilities.js';

export const sideEffectClassSchema = z.enum(['none', 'idempotent', 'non_idempotent']);
export type SideEffectClass = z.infer<typeof sideEffectClassSchema>;

export const nodePortSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  direction: z.enum(['in', 'out']),
  multiple: z.boolean().default(true),
});
export type NodePortDto = z.infer<typeof nodePortSchema>;

export const nodeDefinitionDtoSchema = z.object({
  type: z.string().min(1),
  version: z.number().int().positive(),
  name: z.string().min(1),
  description: z.string(),
  category: nodeCategorySchema,
  iconKey: z.string().min(1),
  sideEffectClass: sideEffectClassSchema,
  requiresCredential: z.boolean().default(false),
  inputs: z.array(nodePortSchema),
  outputs: z.array(nodePortSchema),
  defaultConfig: z.record(z.unknown()),
  configJsonSchema: z.record(z.unknown()),
});
export type NodeDefinitionDto = z.infer<typeof nodeDefinitionDtoSchema>;

export const validationIssueSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  nodeId: z.string().optional(),
  edgeId: z.string().optional(),
  field: z.string().optional(),
  cycleNodeIds: z.array(z.string()).optional(),
});
export type ValidationIssue = z.infer<typeof validationIssueSchema>;
