import { z } from 'zod';
import { createSuccessEnvelopeSchema } from './api.js';

export const livenessDataSchema = z.object({
  status: z.literal('ok'),
  service: z.string(),
  uptimeSec: z.number().nonnegative(),
  timestamp: z.string().datetime(),
});

export type LivenessData = z.infer<typeof livenessDataSchema>;
export const livenessResponseSchema = createSuccessEnvelopeSchema(livenessDataSchema);

export const readinessCheckStatusSchema = z.enum(['up', 'down']);

export const readinessDataSchema = z.object({
  status: z.literal('ready'),
  checks: z.object({
    mongodb: readinessCheckStatusSchema,
    mongodbReplicaSet: readinessCheckStatusSchema,
    redis: readinessCheckStatusSchema,
  }),
  timestamp: z.string().datetime(),
});

export type ReadinessData = z.infer<typeof readinessDataSchema>;
export const readinessResponseSchema = createSuccessEnvelopeSchema(readinessDataSchema);
