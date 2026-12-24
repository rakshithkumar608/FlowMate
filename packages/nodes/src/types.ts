import type { z } from 'zod';
import type { NodeDefinitionDto } from '@flowmate/contracts';

export interface NodeExecutionContext {
  workspaceId: string;
  workflowId: string;
  executionId: string;
  nodeId: string;
  signal: AbortSignal;
  secret?: Record<string, string>;
}

export interface NodeAdapter<TConfig = Record<string, unknown>> {
  validate(config: unknown): { ok: true; data: TConfig } | { ok: false; message: string };
  testConnection?(secret: Record<string, string>): Promise<{ ok: boolean; message?: string }>;
  execute(ctx: NodeExecutionContext, input: unknown, config: TConfig): Promise<unknown>;
  reconcile?(effectKey: string): Promise<{ committed: boolean; output?: unknown }>;
  redact(output: unknown): unknown;
}

export interface BuiltInNodeDefinition extends NodeDefinitionDto {
  configSchema: z.ZodTypeAny;
}
