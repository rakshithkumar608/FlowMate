import { z } from 'zod';
import { createSuccessEnvelopeSchema } from './api.js';

export const nodeCategorySchema = z.enum(['trigger', 'action', 'logic', 'approval']);
export type NodeCategory = z.infer<typeof nodeCategorySchema>;

export const integrationCatalogCapabilitySchema = z.object({
  key: z.string().min(1),
  name: z.string().min(1),
  category: z.enum(['trigger', 'action']),
  description: z.string().min(1),
  authType: z.enum([
    'none',
    'hmac_secret',
    'optional_key',
    'connection_uri',
    'oauth2',
    'oauth2_or_token',
    'webhook_or_token',
  ]),
  implementedInPhase: z.number().int().positive(),
});

export type IntegrationCatalogCapability = z.infer<typeof integrationCatalogCapabilitySchema>;

export const publicCapabilitiesSchema = z.object({
  nodeCategories: z.array(nodeCategorySchema),
  integrations: z.array(integrationCatalogCapabilitySchema),
});

export type PublicCapabilitiesDto = z.infer<typeof publicCapabilitiesSchema>;
export const publicCapabilitiesResponseSchema =
  createSuccessEnvelopeSchema(publicCapabilitiesSchema);
