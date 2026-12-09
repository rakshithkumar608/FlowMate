import { config as loadDotenv } from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { z } from 'zod';

/**
 * Loads the nearest root .env file in development/test without overriding
 * explicitly provided environment variables.
 */
export function loadEnvironmentFile(cwd: string = process.cwd()): void {
  const candidates = [resolve(cwd, '.env'), resolve(cwd, '../../.env')];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      loadDotenv({ path: candidate, override: false });
      break;
    }
  }
}

const baseEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

const serverEnvSchema = baseEnvSchema.extend({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  APP_URL: z.string().url().default('http://localhost:3000'),
  API_URL: z.string().url().default('http://localhost:4000'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI is required')
    .refine(
      (val) => val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://',
    ),
  REDIS_URL: z
    .string()
    .min(1, 'REDIS_URL is required')
    .refine(
      (val) => val.startsWith('redis://') || val.startsWith('rediss://'),
      'REDIS_URL must start with redis:// or rediss://',
    ),
  SESSION_SIGNING_KEY: z
    .string()
    .min(32, 'SESSION_SIGNING_KEY must be at least 32 characters for HMAC/JWT safety'),
  ENCRYPTION_KEY: z
    .string()
    .min(32, 'ENCRYPTION_KEY must be at least 32 characters (32-byte base64 or hex)'),
  KMS_KEY_ID: z.string().default('local-dev-v1'),
  SMTP_URL: z.string().optional().default(''),
  OAUTH_GOOGLE_CLIENT_ID: z.string().optional().default(''),
  OAUTH_GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  OAUTH_GITHUB_CLIENT_ID: z.string().optional().default(''),
  OAUTH_GITHUB_CLIENT_SECRET: z.string().optional().default(''),
  BILLING_WEBHOOK_SECRET: z.string().optional().default(''),
  OBJECT_STORAGE_BUCKET: z.string().optional().default(''),
});

export type ServerEnv = z.infer<typeof serverEnvSchema> & {
  corsOriginsList: string[];
  capabilities: {
    googleOAuthEnabled: boolean;
    githubOAuthEnabled: boolean;
    smtpEnabled: boolean;
    billingWebhookEnabled: boolean;
  };
};

/**
 * Validates server/worker environment variables on boot and fails fast on misconfiguration.
 */
export function parseServerEnv(rawEnv: NodeJS.ProcessEnv = process.env): ServerEnv {
  const parsed = serverEnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  const data = parsed.data;
  const corsOriginsList = data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    ...data,
    corsOriginsList,
    capabilities: {
      googleOAuthEnabled: Boolean(data.OAUTH_GOOGLE_CLIENT_ID && data.OAUTH_GOOGLE_CLIENT_SECRET),
      githubOAuthEnabled: Boolean(data.OAUTH_GITHUB_CLIENT_ID && data.OAUTH_GITHUB_CLIENT_SECRET),
      smtpEnabled: Boolean(data.SMTP_URL),
      billingWebhookEnabled: Boolean(data.BILLING_WEBHOOK_SECRET),
    },
  };
}
