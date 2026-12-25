const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);
const EXPRESSION_BLOCK_RE = /\{\{([\s\S]*?)\}\}/g;
const SEGMENT_RE = /^[A-Za-z_][A-Za-z0-9_-]*$/;

export interface ParsedExpressionIssue {
  expression: string;
  message: string;
}

export interface ExpressionScanResult {
  referencedNodeIds: string[];
  issues: ParsedExpressionIssue[];
}

export function scanExpressions(input: string): ExpressionScanResult {
  const referencedNodeIds: string[] = [];
  const issues: ParsedExpressionIssue[] = [];
  const seenNodes = new Set<string>();

  EXPRESSION_BLOCK_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = EXPRESSION_BLOCK_RE.exec(input)) !== null) {
    const raw = (match[1] ?? '').trim();
    const full = match[0];

    if (!raw) {
      issues.push({ expression: full, message: 'Empty expression is not allowed.' });
      continue;
    }

    if (/[()+\-*/;=[\]`'"!<>?:,&|^~%]/.test(raw)) {
      issues.push({
        expression: full,
        message: 'Arbitrary JavaScript expressions and function calls are forbidden.',
      });
      continue;
    }

    const segments = raw.split('.');
    if (segments.some((s) => !SEGMENT_RE.test(s))) {
      issues.push({ expression: full, message: 'Expression path contains invalid characters.' });
      continue;
    }

    if (segments.some((s) => FORBIDDEN_SEGMENTS.has(s))) {
      issues.push({ expression: full, message: 'Forbidden prototype property reference.' });
      continue;
    }

    if (segments[0] === 'trigger') {
      if (segments.length < 2) {
        issues.push({ expression: full, message: 'Trigger reference must specify a field path.' });
      }
      continue;
    }

    if (segments[0] === 'nodes') {
      const nodeId = segments[1];
      if (!nodeId || segments[2] !== 'output' || segments.length < 4) {
        issues.push({
          expression: full,
          message: 'Node references must follow {{nodes.<nodeId>.output.<field>}}.',
        });
        continue;
      }
      if (!seenNodes.has(nodeId)) {
        seenNodes.add(nodeId);
        referencedNodeIds.push(nodeId);
      }
      continue;
    }

    issues.push({
      expression: full,
      message: 'Expressions must start with trigger. or nodes.<nodeId>.output.',
    });
  }

  return { referencedNodeIds, issues };
}

export function collectStringValues(
  value: unknown,
  prefix = '',
): Array<{ field: string; text: string }> {
  const results: Array<{ field: string; text: string }> = [];
  if (typeof value === 'string') {
    if (value.includes('{{')) results.push({ field: prefix || 'config', text: value });
    return results;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      results.push(...collectStringValues(item, `${prefix}[${idx}]`));
    });
    return results;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const next = prefix ? `${prefix}.${k}` : k;
      results.push(...collectStringValues(v, next));
    }
  }
  return results;
}
