import { describe, expect, it } from 'vitest';
import { hasCapability, workspaceSlugSchema } from '@flowmate/contracts';

describe('RBAC & Workspace Slug Validation', () => {
  it('enforces capability matrix per role', () => {
    expect(hasCapability('owner', [], 'billing:manage')).toBe(true);
    expect(hasCapability('admin', [], 'team:manage')).toBe(true);
    expect(hasCapability('admin', [], 'billing:manage')).toBe(false);
    expect(hasCapability('editor', [], 'workflow:write')).toBe(true);
    expect(hasCapability('editor', [], 'team:manage')).toBe(false);
    expect(hasCapability('viewer', [], 'workflow:read')).toBe(true);
    expect(hasCapability('viewer', [], 'workflow:write')).toBe(false);
  });

  it('rejects reserved and malformed slugs', () => {
    expect(workspaceSlugSchema.safeParse('admin').success).toBe(false);
    expect(workspaceSlugSchema.safeParse('api').success).toBe(false);
    expect(workspaceSlugSchema.safeParse('ab').success).toBe(false);
    expect(workspaceSlugSchema.safeParse('-invalid-').success).toBe(false);
    expect(workspaceSlugSchema.safeParse('acme-ops-1').success).toBe(true);
  });
});
