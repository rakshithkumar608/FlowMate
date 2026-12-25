import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { validateWorkflowGraph, ValidatableNodeSpec } from './validator.js';
import { scanExpressions } from './expression.js';

const testRegistry = new Map<string, ValidatableNodeSpec>([
  [
    'manual',
    {
      type: 'manual',
      version: 1,
      name: 'Manual',
      description: '',
      category: 'trigger',
      iconKey: 'manual',
      sideEffectClass: 'none',
      requiresCredential: false,
      inputs: [],
      outputs: [{ id: 'out', label: 'Out', direction: 'out', multiple: true }],
      defaultConfig: {},
      configJsonSchema: {},
      configSchema: z.object({}).passthrough(),
    },
  ],
  [
    'http',
    {
      type: 'http',
      version: 1,
      name: 'HTTP',
      description: '',
      category: 'action',
      iconKey: 'http',
      sideEffectClass: 'non_idempotent',
      requiresCredential: false,
      inputs: [{ id: 'in', label: 'In', direction: 'in', multiple: true }],
      outputs: [{ id: 'out', label: 'Out', direction: 'out', multiple: true }],
      defaultConfig: {},
      configJsonSchema: {},
      configSchema: z.object({ url: z.string().min(1) }),
    },
  ],
]);

describe('scanExpressions', () => {
  it('accepts valid trigger and node output references', () => {
    const res = scanExpressions('Hello {{trigger.body.email}} {{nodes.http_1.output.status}}');
    expect(res.issues).toEqual([]);
    expect(res.referencedNodeIds).toEqual(['http_1']);
  });

  it('rejects prototype keys and JS expressions', () => {
    expect(scanExpressions('{{__proto__.polluted}}').issues.length).toBeGreaterThan(0);
    expect(scanExpressions('{{constructor.name}}').issues.length).toBeGreaterThan(0);
    expect(scanExpressions('{{1+1}}').issues.length).toBeGreaterThan(0);
  });
});

describe('validateWorkflowGraph', () => {
  it('passes valid acyclic graph', () => {
    const res = validateWorkflowGraph(
      {
        nodes: [
          { id: 't1', type: 'manual', version: 1, label: 'Start', position: { x: 0, y: 0 }, config: {} },
          { id: 'h1', type: 'http', version: 1, label: 'Fetch', position: { x: 200, y: 0 }, config: { url: 'https://example.com' } },
        ],
        edges: [{ id: 'e1', source: 't1', sourceHandle: 'out', target: 'h1', targetHandle: 'in' }],
      },
      testRegistry,
    );
    expect(res.valid).toBe(true);
    expect(res.topologicalOrder).toEqual(['t1', 'h1']);
  });

  it('detects cycles via Kahn topological sort', () => {
    const res = validateWorkflowGraph(
      {
        nodes: [
          { id: 't1', type: 'manual', version: 1, label: 'Start', position: { x: 0, y: 0 }, config: {} },
          { id: 'h1', type: 'http', version: 1, label: 'A', position: { x: 100, y: 0 }, config: { url: 'https://a.test' } },
          { id: 'h2', type: 'http', version: 1, label: 'B', position: { x: 200, y: 0 }, config: { url: 'https://b.test' } },
        ],
        edges: [
          { id: 'e1', source: 't1', sourceHandle: 'out', target: 'h1', targetHandle: 'in' },
          { id: 'e2', source: 'h1', sourceHandle: 'out', target: 'h2', targetHandle: 'in' },
          { id: 'e3', source: 'h2', sourceHandle: 'out', target: 'h1', targetHandle: 'in' },
        ],
      },
      testRegistry,
    );
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.code === 'CYCLE_DETECTED')).toBe(true);
  });

  it('rejects downstream expression references', () => {
    const res = validateWorkflowGraph(
      {
        nodes: [
          { id: 't1', type: 'manual', version: 1, label: 'Start', position: { x: 0, y: 0 }, config: {} },
          { id: 'h1', type: 'http', version: 1, label: 'First', position: { x: 100, y: 0 }, config: { url: 'https://a.test?x={{nodes.h2.output.id}}' } },
          { id: 'h2', type: 'http', version: 1, label: 'Second', position: { x: 200, y: 0 }, config: { url: 'https://b.test' } },
        ],
        edges: [
          { id: 'e1', source: 't1', sourceHandle: 'out', target: 'h1', targetHandle: 'in' },
          { id: 'e2', source: 'h1', sourceHandle: 'out', target: 'h2', targetHandle: 'in' },
        ],
      },
      testRegistry,
    );
    expect(res.valid).toBe(false);
    expect(res.issues.some((i) => i.code === 'NON_UPSTREAM_REFERENCE')).toBe(true);
  });
});
