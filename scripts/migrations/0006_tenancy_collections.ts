import type { Db } from 'mongodb';
import type { MigrationDefinition } from './0001_init_migrations_collection.js';

export const migration0006: MigrationDefinition = {
  id: '0006_tenancy_collections',
  description:
    'Create workspaces, memberships, invitations, notifications, and auditEvents collections and indexes',
  async up(db: Db) {
    await db
      .collection('workspaces')
      .createIndexes([
        { key: { slug: 1 }, name: 'uniq_workspaces_slug', unique: true },
        { key: { ownerId: 1 }, name: 'idx_workspaces_owner' },
      ]);

    await db
      .collection('memberships')
      .createIndexes([
        { key: { workspaceId: 1, userId: 1 }, name: 'uniq_memberships_ws_user', unique: true },
        { key: { userId: 1 }, name: 'idx_memberships_user' },
      ]);

    await db
      .collection('invitations')
      .createIndexes([
        { key: { tokenHash: 1 }, name: 'uniq_invitations_token_hash', unique: true },
        {
          key: { workspaceId: 1, emailNormalized: 1, status: 1 },
          name: 'idx_invitations_ws_email_status',
        },
        { key: { expiresAt: 1 }, name: 'ttl_invitations_expires', expireAfterSeconds: 0 },
      ]);

    await db
      .collection('notifications')
      .createIndexes([
        { key: { userId: 1, readAt: 1, createdAt: -1 }, name: 'idx_notifications_user_unread' },
        { key: { workspaceId: 1, createdAt: -1 }, name: 'idx_notifications_ws_created' },
      ]);

    await db
      .collection('auditEvents')
      .createIndexes([{ key: { workspaceId: 1, createdAt: -1 }, name: 'idx_audit_ws_created' }]);
  },
};