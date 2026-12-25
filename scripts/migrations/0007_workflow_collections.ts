import type { Db } from 'mongodb';
import type { MigrationDefinition } from './0001_init_migrations_collection.js';

export const migration0007: MigrationDefinition = {
  id: '0007_workflow_collections',
  description: 'Create workflows, workflowVersions, and triggers collections and indexes',
  async up(db: Db) {
    await db
      .collection('workflows')
      .createIndexes([
        {
          key: { workspaceId: 1, lifecycle: 1, updatedAt: -1 },
          name: 'idx_workflows_ws_lifecycle_updated',
        },
        { key: { workspaceId: 1, name: 1 }, name: 'idx_workflows_ws_name' },
      ]);

    await db
      .collection('workflowVersions')
      .createIndexes([
        {
          key: { workflowId: 1, version: 1 },
          name: 'uniq_workflow_versions_wf_ver',
          unique: true,
        },
        { key: { workspaceId: 1, workflowId: 1 }, name: 'idx_workflow_versions_ws_wf' },
      ]);

    await db
      .collection('triggers')
      .createIndexes([
        { key: { enabled: 1, type: 1, nextFireAt: 1 }, name: 'idx_triggers_scheduler' },
        {
          key: { publicId: 1 },
          name: 'uniq_triggers_public_id',
          unique: true,
          sparse: true,
        },
        { key: { workspaceId: 1, workflowId: 1 }, name: 'idx_triggers_ws_wf' },
      ]);
  },
};
