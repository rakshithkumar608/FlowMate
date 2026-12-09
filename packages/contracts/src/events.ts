import { z } from 'zod';

export const socketEventTypeSchema = z.enum([
  'run.created',
  'run.status',
  'node.started',
  'node.completed',
  'node.failed',
  'node.retry',
  'approval.requested',
  'approval.decided',
  'usage.updated',
  'notification.created',
]);

export const socketEventEnvelopeSchema = z.object({
  eventId: z.string().min(1),
  workspaceId: z.string().min(1),
  runId: z.string().optional(),
  sequence: z.number().int().nonnegative(),
  type: socketEventTypeSchema,
  occurredAt: z.string().datetime(),
  data: z.record(z.unknown()),
});

export type SocketEventEnvelope = z.infer<typeof socketEventEnvelopeSchema>;
