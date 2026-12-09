import { z } from 'zod';

export const apiMetaSchema = z.object({
  requestId: z.string().min(1),
  nextCursor: z.string().optional(),
});

export type ApiMeta = z.infer<typeof apiMetaSchema>;

export const apiErrorDetailSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  details: z.unknown().optional(),
  requestId: z.string().min(1),
});

export const apiErrorEnvelopeSchema = z.object({
  error: apiErrorDetailSchema,
});

export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelopeSchema>;

export function createSuccessEnvelopeSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    data: dataSchema,
    meta: apiMetaSchema,
  });
}

export interface ApiSuccessEnvelope<T> {
  data: T;
  meta: ApiMeta;
}
