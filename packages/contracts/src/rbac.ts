import z from "zod";

export const roleSchema = z.enum(['owner', 'admin', 'editor', 'viewer']);
export type Role = z.infer<typeof roleSchema>;

export const capabilitySchema = z.enum([
  'workflow:read',
  'workflow:write',
  'workflow:publish',
  'run:read',
  'run:execute',
  'credential:manage',
  'team:manage',
  'billing:manage',
  'approval:decide',
]);
export type Capability = z.infer<typeof capabilitySchema>;

export const ROLE_CAPABILITIES: Record<Role, readonly Capability[]> = {
  owner: [
    'workflow:read',
    'workflow:write',
    'workflow:publish',
    'run:read',
    'run:execute',
    'credential:manage',
    'team:manage',
    'billing:manage',
    'approval:decide',
  ],
  admin: [
    'workflow:read',
    'workflow:write',
    'workflow:publish',
    'run:read',
    'run:execute',
    'credential:manage',
    'team:manage',
    'approval:decide',
  ],
  editor: ['workflow:read', 'workflow:write', 'run:read', 'run:execute'],
  viewer: ['workflow:read', 'run:read'],
};

export function hasCapability(
  role: Role,
  explicitCapabilities: readonly string[],
  required: Capability,
): boolean {
  if (ROLE_CAPABILITIES[role].includes(required)) return true;
  return explicitCapabilities.includes(required);
}