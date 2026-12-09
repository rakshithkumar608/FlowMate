export const FLOWMATE_COLORS = {
  surface: '#FFFFFF',
  background: '#F8FAFC',
  emerald: '#059669',
  emeraldHover: '#047857',
  mintActive: '#D1FAE5',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  error: '#DC2626',
  warning: '#F59E0B',
  info: '#2563EB',
  nodeAccentPurple: '#6366F1',
} as const;

export const RUNTIME_LIMITS = {
  maxPayloadBytes: 1024 * 1024, // 1 MB
  defaultNodeTimeoutMs: 30_000, // 30s
  defaultRunTimeoutMs: 300_000, // 5m excluding explicit waits
  maxGraphNodes: 100,
  maxGraphEdges: 200,
} as const;
