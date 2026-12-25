import type { z } from 'zod';
import {
  GRAPH_LIMITS,
  NodeDefinitionDto,
  ValidationIssue,
  WorkflowGraph,
} from '@flowmate/contracts';
import { collectStringValues, scanExpressions } from './expression.js';

export interface ValidatableNodeSpec extends NodeDefinitionDto {
  configSchema: z.ZodTypeAny;
}

export interface GraphValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  warnings: ValidationIssue[];
  topologicalOrder: string[];
}

export function validateWorkflowGraph(
  graph: WorkflowGraph,
  registry: ReadonlyMap<string, ValidatableNodeSpec>,
): GraphValidationResult {
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (graph.nodes.length === 0) {
    issues.push({ code: 'EMPTY_GRAPH', message: 'Workflow must contain at least one node.' });
    return { valid: false, issues, warnings, topologicalOrder: [] };
  }

  if (graph.nodes.length > GRAPH_LIMITS.maxNodes) {
    issues.push({
      code: 'TOO_MANY_NODES',
      message: `Graph exceeds maximum limit of ${GRAPH_LIMITS.maxNodes} nodes.`,
    });
  }

  if (graph.edges.length > GRAPH_LIMITS.maxEdges) {
    issues.push({
      code: 'TOO_MANY_EDGES',
      message: `Graph exceeds maximum limit of ${GRAPH_LIMITS.maxEdges} edges.`,
    });
  }

  const nodeMap = new Map<string, WorkflowGraph['nodes'][number]>();
  const triggerIds: string[] = [];

  for (const node of graph.nodes) {
    if (nodeMap.has(node.id)) {
      issues.push({
        code: 'DUPLICATE_NODE_ID',
        nodeId: node.id,
        message: `Duplicate node ID "${node.id}".`,
      });
      continue;
    }
    nodeMap.set(node.id, node);

    const spec = registry.get(node.type);
    if (!spec) {
      issues.push({
        code: 'UNKNOWN_NODE_TYPE',
        nodeId: node.id,
        message: `Unknown node type "${node.type}".`,
      });
      continue;
    }

    if (spec.category === 'trigger') triggerIds.push(node.id);

    const parsedConfig = spec.configSchema.safeParse(node.config ?? {});
    if (!parsedConfig.success) {
      for (const err of parsedConfig.error.issues) {
        issues.push({
          code: 'INVALID_NODE_CONFIG',
          nodeId: node.id,
          field: err.path.join('.') || 'config',
          message: err.message,
        });
      }
    }

    if (spec.requiresCredential && !node.credentialRef) {
      issues.push({
        code: 'MISSING_CREDENTIAL',
        nodeId: node.id,
        field: 'credentialRef',
        message: `Node "${node.label}" requires a connected credential.`,
      });
    }
  }

  if (triggerIds.length === 0) {
    issues.push({ code: 'MISSING_TRIGGER', message: 'Workflow must include a trigger node.' });
  } else if (triggerIds.length > 1) {
    issues.push({
      code: 'MULTIPLE_TRIGGERS',
      message: `Workflow supports exactly 1 trigger node (found ${triggerIds.length}).`,
    });
  }

  const edgeIds = new Set<string>();
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const id of nodeMap.keys()) {
    adj.set(id, []);
    inDegree.set(id, 0);
  }

  for (const edge of graph.edges) {
    if (edgeIds.has(edge.id)) {
      issues.push({
        code: 'DUPLICATE_EDGE_ID',
        edgeId: edge.id,
        message: `Duplicate edge ID "${edge.id}".`,
      });
      continue;
    }
    edgeIds.add(edge.id);

    const src = nodeMap.get(edge.source);
    const tgt = nodeMap.get(edge.target);
    if (!src || !tgt) {
      issues.push({
        code: 'INVALID_EDGE_ENDPOINT',
        edgeId: edge.id,
        message: `Edge "${edge.id}" references a missing node.`,
      });
      continue;
    }

    const srcSpec = registry.get(src.type);
    const tgtSpec = registry.get(tgt.type);
    if (srcSpec && !srcSpec.outputs.some((p) => p.id === edge.sourceHandle)) {
      issues.push({
        code: 'INVALID_SOURCE_PORT',
        edgeId: edge.id,
        nodeId: src.id,
        message: `Invalid output port "${edge.sourceHandle}" on node "${src.id}" (${src.type}).`,
      });
    }
    if (tgtSpec && !tgtSpec.inputs.some((p) => p.id === edge.targetHandle)) {
      issues.push({
        code: 'INVALID_TARGET_PORT',
        edgeId: edge.id,
        nodeId: tgt.id,
        message: `Invalid input port "${edge.targetHandle}" on node "${tgt.id}" (${tgt.type}).`,
      });
    }

    adj.get(src.id)!.push(tgt.id);
    inDegree.set(tgt.id, (inDegree.get(tgt.id) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const topologicalOrder: string[] = [];
  while (queue.length > 0) {
    const current = queue.shift()!;
    topologicalOrder.push(current);
    for (const next of adj.get(current) ?? []) {
      const updated = (inDegree.get(next) ?? 0) - 1;
      inDegree.set(next, updated);
      if (updated === 0) queue.push(next);
    }
  }

  if (topologicalOrder.length !== nodeMap.size) {
    const cycleNodeIds = [...nodeMap.keys()].filter((id) => !topologicalOrder.includes(id));
    issues.push({
      code: 'CYCLE_DETECTED',
      cycleNodeIds,
      message: `Workflow contains a cycle involving nodes: ${cycleNodeIds.join(', ')}.`,
    });
  }

  if (triggerIds.length === 1) {
    const visited = new Set<string>([triggerIds[0]!]);
    const bfs = [triggerIds[0]!];
    while (bfs.length > 0) {
      const curr = bfs.shift()!;
      for (const nxt of adj.get(curr) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          bfs.push(nxt);
        }
      }
    }
    for (const id of nodeMap.keys()) {
      if (!visited.has(id)) {
        issues.push({
          code: 'UNREACHABLE_NODE',
          nodeId: id,
          message: `Node "${id}" is not reachable from the trigger node.`,
        });
      }
    }
  }

  const ancestors = new Map<string, Set<string>>();
  for (const id of topologicalOrder) {
    if (!ancestors.has(id)) ancestors.set(id, new Set());
    const currAnc = ancestors.get(id)!;
    for (const next of adj.get(id) ?? []) {
      if (!ancestors.has(next)) ancestors.set(next, new Set());
      const nextAnc = ancestors.get(next)!;
      nextAnc.add(id);
      for (const a of currAnc) nextAnc.add(a);
    }
  }

  for (const node of graph.nodes) {
    const strings = collectStringValues(node.config ?? {});
    const allowedUpstream = ancestors.get(node.id) ?? new Set<string>();
    for (const entry of strings) {
      const scan = scanExpressions(entry.text);
      for (const exIssue of scan.issues) {
        issues.push({
          code: 'INVALID_EXPRESSION',
          nodeId: node.id,
          field: entry.field,
          message: `${exIssue.expression}: ${exIssue.message}`,
        });
      }
      for (const refId of scan.referencedNodeIds) {
        if (!nodeMap.has(refId)) {
          issues.push({
            code: 'UNKNOWN_EXPRESSION_NODE',
            nodeId: node.id,
            field: entry.field,
            message: `Expression references non-existent node "${refId}".`,
          });
        } else if (!allowedUpstream.has(refId)) {
          issues.push({
            code: 'NON_UPSTREAM_REFERENCE',
            nodeId: node.id,
            field: entry.field,
            message: `Expression references "${refId}", which is not an upstream ancestor of "${node.id}".`,
          });
        }
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    warnings,
    topologicalOrder,
  };
}
