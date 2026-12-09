import { describe, expect, it } from 'vitest';
import { parseServerEnv } from './env.js';

describe('parseServerEnv', () => {
  const validEnv = {
    NODE_ENV: 'test',
    PORT: '4000',
    MONGODB_URI: 'mongodb://127.0.0.1:27017/flowmate_test?replicaSet=rs0',
    REDIS_URL: 'redis://127.0.0.1:6379',
    SESSION_SIGNING_KEY: '0123456789abcdef0123456789abcdef',
    ENCRYPTION_KEY: '0123456789abcdef0123456789abcdef',
  };

  it('parses valid environment and defaults optional integrations to disabled', () => {
    const env = parseServerEnv(validEnv);
    expect(env.PORT).toBe(4000);
    expect(env.capabilities.googleOAuthEnabled).toBe(false);
    expect(env.capabilities.githubOAuthEnabled).toBe(false);
    expect(env.capabilities.smtpEnabled).toBe(false);
  });

  it('throws when required MongoDB URI or keys are missing', () => {
    expect(() => parseServerEnv({ NODE_ENV: 'test' })).toThrow(/Invalid environment configuration/);
  });

  it('throws when MONGODB_URI scheme is invalid', () => {
    expect(() =>
      parseServerEnv({
        ...validEnv,
        MONGODB_URI: 'postgres://localhost/db',
      }),
    ).toThrow(/MONGODB_URI/);
  });
});
