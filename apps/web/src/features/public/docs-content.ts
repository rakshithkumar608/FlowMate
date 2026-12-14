export interface DocArticle {
  slug: string;
  section: 'Getting Started' | 'Workflows' | 'Integrations' | 'API Reference';
  title: string;
  summary: string;
  headings: Array<{ id: string; label: string }>;
  body: Array<{ id: string; heading: string; paragraphs: string[]; code?: string }>;
}

export const DOC_ARTICLES: readonly DocArticle[] = [
  {
    slug: 'overview',
    section: 'Getting Started',
    title: 'Welcome to FlowMate',
    summary:
      'Deterministic workflow automation with inspectable executions and safe failure recovery.',
    headings: [
      { id: 'what-is-flowmate', label: 'What is FlowMate?' },
      { id: 'quick-start', label: 'Quick Start' },
      { id: 'core-concepts', label: 'Core Concepts' },
    ],
    body: [
      {
        id: 'what-is-flowmate',
        heading: 'What is FlowMate?',
        paragraphs: [
          'FlowMate lets teams build versioned DAG workflows connecting triggers, logic gates, approvals, and external integrations.',
          'Every published workflow version is immutable so in-flight executions remain deterministic while you edit new drafts.',
        ],
      },
      {
        id: 'quick-start',
        heading: 'Quick Start',
        paragraphs: [
          '1. Create an account and initialize a workspace for your team automations.',
          '2. Connect your triggers and integration credentials using AES-256-GCM envelope encryption.',
          '3. Build and validate your DAG workflow, publish a version, and inspect step-by-step runs in real time.',
        ],
      },
      {
        id: 'core-concepts',
        heading: 'Core Concepts',
        paragraphs: [
          'Workflows begin from a single trigger (Manual, Signed Webhook, or Cron Schedule) and persist node checkpoints in MongoDB.',
          'When a downstream provider fails, FlowMate preserves completed checkpoints so you can inspect redacted logs and resume from the failed node without repeating earlier side effects.',
        ],
      },
    ],
  },
  {
    slug: 'workflows',
    section: 'Workflows',
    title: 'Workflows & DAG Validation',
    summary: 'Versioned graphs, Kahn cycle detection, and safe {{nodes...}} data mappings.',
    headings: [
      { id: 'graph-contract', label: 'Graph Contract' },
      { id: 'expressions', label: 'Data Mapping Expressions' },
    ],
    body: [
      {
        id: 'graph-contract',
        heading: 'Graph Contract',
        paragraphs: [
          'FlowMate validates unique node IDs, valid edge source/target handles, trigger reachability, and acyclic topology using Kahn topological sorting before allowing a workflow version to publish.',
        ],
      },
      {
        id: 'expressions',
        heading: 'Data Mapping Expressions',
        paragraphs: [
          'Reference upstream outputs safely using restricted template paths without arbitrary code execution or prototype traversal:',
        ],
        code: '{{nodes.validate_enquiry.output.email}}',
      },
    ],
  },
  {
    slug: 'integrations',
    section: 'Integrations',
    title: 'Supported Integrations',
    summary: 'Focused initial triggers and action adapters with encrypted credentials.',
    headings: [
      { id: 'initial-adapters', label: 'Initial Adapters' },
      { id: 'security-model', label: 'Credential Security' },
    ],
    body: [
      {
        id: 'initial-adapters',
        heading: 'Initial Adapters',
        paragraphs: [
          'FlowMate supports Manual Trigger, Signed Webhook, Cron Schedule, SSRF-hardened HTTP Request, MongoDB, Gmail, Slack, GitHub, Google Sheets, Notion, and Discord.',
        ],
      },
      {
        id: 'security-model',
        heading: 'Credential Security',
        paragraphs: [
          'OAuth tokens, webhook signing secrets, and API keys are protected with envelope encryption in MongoDB and redacted automatically from browser logs and API error responses.',
        ],
      },
    ],
  },
  {
    slug: 'rest-api',
    section: 'API Reference',
    title: 'REST API v1 & Webhooks',
    summary: 'Same-origin /api/v1 endpoints, OpenAPI 3.1 contracts, and signed webhook headers.',
    headings: [
      { id: 'catalog-probes', label: 'Public & Health Endpoints' },
      { id: 'envelope', label: 'Response Envelope' },
    ],
    body: [
      {
        id: 'catalog-probes',
        heading: 'Public & Health Endpoints',
        paragraphs: [
          'Verify API liveness, MongoDB Replica Set / Redis readiness, and inspect live public catalog data:',
        ],
        code: 'GET /api/v1/health/live\nGET /api/v1/health/ready\nGET /api/v1/plans\nGET /api/v1/capabilities',
      },
      {
        id: 'envelope',
        heading: 'Response Envelope',
        paragraphs: [
          'All REST responses follow a strict { data, meta: { requestId } } shape on success and { error: { code, message, requestId } } on failure.',
        ],
      },
    ],
  },
];

export function searchDocArticles(query: string): DocArticle[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...DOC_ARTICLES];
  return DOC_ARTICLES.filter(
    (doc) =>
      doc.title.toLowerCase().includes(q) ||
      doc.summary.toLowerCase().includes(q) ||
      doc.body.some((b) => b.paragraphs.some((p) => p.toLowerCase().includes(q))),
  );
}
