import { MongoClient, ObjectId } from 'mongodb';
import type {
  CreateInvitationRequest,
  InvitationDto,
  MembershipDto,
  UpdateMembershipRequest,
} from '@flowmate/contracts';
import { AppError } from '../middleware/errorHandler.js';
import { AuditRepository } from '../repositories/audit.repo.js';
import { InvitationRepository, toInvitationDto } from '../repositories/invitation.repo.js';
import { MembershipRepository } from '../repositories/membership.repo.js';
import { NotificationRepository } from '../repositories/notification.repo.js';
import { UserRepository } from '../repositories/user.repo.js';
import { WorkspaceDocument, WorkspaceRepository } from '../repositories/workspace.repo.js';
import { EmailService } from './email.service.js';
import { TokenService } from './token.service.js';

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export class InvitationService {
  constructor(
    private readonly mongoClient: MongoClient,
    private readonly workspaceRepo: WorkspaceRepository,
    private readonly membershipRepo: MembershipRepository,
    private readonly invitationRepo: InvitationRepository,
    private readonly notificationRepo: NotificationRepository,
    private readonly auditRepo: AuditRepository,
    private readonly userRepo: UserRepository,
    private readonly tokenService: TokenService,
    private readonly emailService: EmailService,
  ) { }

  async listMembers(workspaceId: ObjectId): Promise<MembershipDto[]> {
    const memberships = await this.membershipRepo.listByWorkspace(workspaceId);
    const result: MembershipDto[] = [];
    for (const m of memberships) {
      const user = await this.userRepo.findById(m.userId.toHexString());
      if (!user) continue;
      result.push({
        id: m._id.toHexString(),
        workspaceId: m.workspaceId.toHexString(),
        userId: m.userId.toHexString(),
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        role: m.role,
        capabilities: m.capabilities,
        lastActiveAt: m.lastActiveAt.toISOString(),
        createdAt: m.createdAt.toISOString(),
      });
    }
    return result;
  }

  async updateMember(
    workspaceId: ObjectId,
    actorId: ObjectId,
    membershipIdRaw: string,
    input: UpdateMembershipRequest,
  ): Promise<MembershipDto> {
    if (!ObjectId.isValid(membershipIdRaw)) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    }
    const membershipId = new ObjectId(membershipIdRaw);
    const existing = await this.membershipRepo.findByIdInWorkspace(workspaceId, membershipId);
    if (!existing) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    }

    if (existing.role === 'owner' && input.role && input.role !== 'owner') {
      const ownerCount = await this.membershipRepo.countOwners(workspaceId);
      if (ownerCount <= 1) {
        throw new AppError(
          409,
          'LAST_OWNER_REQUIRED',
          'A workspace must retain at least one owner.',
        );
      }
    }

    const updated = await this.membershipRepo.updateMember(workspaceId, membershipId, input);
    if (!updated) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');

    await this.auditRepo.record({
      workspaceId,
      actorId,
      action: 'member.updated',
      targetType: 'membership',
      targetId: updated._id.toHexString(),
      metadata: { role: updated.role },
    });

    const user = await this.userRepo.findById(updated.userId.toHexString());
    return {
      id: updated._id.toHexString(),
      workspaceId: updated.workspaceId.toHexString(),
      userId: updated.userId.toHexString(),
      name: user?.name ?? 'Unknown',
      email: user?.email ?? 'unknown@example.com',
      avatarUrl: user?.avatarUrl ?? null,
      role: updated.role,
      capabilities: updated.capabilities,
      lastActiveAt: updated.lastActiveAt.toISOString(),
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async removeMember(
    workspaceId: ObjectId,
    actorId: ObjectId,
    membershipIdRaw: string,
  ): Promise<void> {
    if (!ObjectId.isValid(membershipIdRaw)) {
      throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');
    }
    const membershipId = new ObjectId(membershipIdRaw);
    const existing = await this.membershipRepo.findByIdInWorkspace(workspaceId, membershipId);
    if (!existing) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member not found.');

    if (existing.role === 'owner') {
      const ownerCount = await this.membershipRepo.countOwners(workspaceId);
      if (ownerCount <= 1) {
        throw new AppError(
          409,
          'LAST_OWNER_REQUIRED',
          'Cannot remove the last owner from a workspace.',
        );
      }
    }

    await this.membershipRepo.removeMember(workspaceId, membershipId);
    await this.auditRepo.record({
      workspaceId,
      actorId,
      action: 'member.removed',
      targetType: 'membership',
      targetId: membershipId.toHexString(),
    });
  }

  async listInvitations(workspaceId: ObjectId): Promise<InvitationDto[]> {
    const docs = await this.invitationRepo.listByWorkspace(workspaceId);
    return docs.map(toInvitationDto);
  }

  async createInvitation(
    workspace: WorkspaceDocument,
    inviterId: ObjectId,
    input: CreateInvitationRequest,
  ): Promise<InvitationDto> {
    this.emailService.assertDeliveryAvailable();
    const emailNormalized = input.email.trim().toLowerCase();

    const existingUser = await this.userRepo.findByEmailNormalized(emailNormalized);
    if (existingUser) {
      const alreadyMember = await this.membershipRepo.findByWorkspaceAndUser(
        workspace._id,
        existingUser._id,
      );
      if (alreadyMember) {
        throw new AppError(409, 'ALREADY_MEMBER', 'This user is already a member of the workspace.');
      }
    }

    const pending = await this.invitationRepo.findPendingByEmail(workspace._id, emailNormalized);
    if (pending) {
      throw new AppError(
        409,
        'INVITATION_EXISTS',
        'A pending invitation already exists for this email.',
      );
    }

    const inviter = await this.userRepo.findById(inviterId.toHexString());
    const rawToken = this.tokenService.generateOpaqueToken(32);
    const tokenHash = this.tokenService.hashOpaqueToken(rawToken);
    const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

    const session = this.mongoClient.startSession();
    let createdDto!: InvitationDto;
    try {
      await session.withTransaction(async () => {
        const doc = await this.invitationRepo.create(
          {
            workspaceId: workspace._id,
            emailNormalized,
            role: input.role,
            tokenHash,
            invitedBy: inviterId,
            expiresAt,
          },
          session,
        );
        await this.auditRepo.record(
          {
            workspaceId: workspace._id,
            actorId: inviterId,
            action: 'invitation.created',
            targetType: 'invitation',
            targetId: doc._id.toHexString(),
            metadata: { role: input.role },
          },
          session,
        );
        await this.emailService.sendInvitationEmail(
          emailNormalized,
          workspace.name,
          inviter?.name ?? 'A teammate',
          input.role,
          rawToken,
        );
        createdDto = toInvitationDto(doc);
      });
    } finally {
      await session.endSession();
    }

    return createdDto;
  }

  async resendInvitation(
    workspace: WorkspaceDocument,
    actorId: ObjectId,
    invitationIdRaw: string,
  ): Promise<InvitationDto> {
    this.emailService.assertDeliveryAvailable();
    if (!ObjectId.isValid(invitationIdRaw)) {
      throw new AppError(404, 'INVITATION_NOT_FOUND', 'Invitation not found.');
    }
    const invitationId = new ObjectId(invitationIdRaw);
    const inviter = await this.userRepo.findById(actorId.toHexString());
    const rawToken = this.tokenService.generateOpaqueToken(32);
    const tokenHash = this.tokenService.hashOpaqueToken(rawToken);
    const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

    const updated = await this.invitationRepo.rotateToken(
      workspace._id,
      invitationId,
      tokenHash,
      expiresAt,
    );
    if (!updated) {
      throw new AppError(404, 'INVITATION_NOT_FOUND', 'Pending invitation not found.');
    }

    await this.emailService.sendInvitationEmail(
      updated.emailNormalized,
      workspace.name,
      inviter?.name ?? 'A teammate',
      updated.role,
      rawToken,
    );
    return toInvitationDto(updated);
  }

  async revokeInvitation(
    workspaceId: ObjectId,
    actorId: ObjectId,
    invitationIdRaw: string,
  ): Promise<void> {
    if (!ObjectId.isValid(invitationIdRaw)) {
      throw new AppError(404, 'INVITATION_NOT_FOUND', 'Invitation not found.');
    }
    const revoked = await this.invitationRepo.revoke(workspaceId, new ObjectId(invitationIdRaw));
    if (!revoked) throw new AppError(404, 'INVITATION_NOT_FOUND', 'Pending invitation not found.');

    await this.auditRepo.record({
      workspaceId,
      actorId,
      action: 'invitation.revoked',
      targetType: 'invitation',
      targetId: invitationIdRaw,
    });
  }

  async acceptInvitation(
    userId: ObjectId,
    rawToken: string,
  ): Promise<{ workspaceSlug: string; role: string }> {
    const user = await this.userRepo.findById(userId.toHexString());
    if (!user || !user.verifiedAt) {
      throw new AppError(
        403,
        'EMAIL_NOT_VERIFIED',
        'Verify your email address before accepting invitations.',
      );
    }

    const tokenHash = this.tokenService.hashOpaqueToken(rawToken);
    const invite = await this.invitationRepo.findByTokenHash(tokenHash);
    if (!invite) {
      throw new AppError(400, 'INVALID_INVITATION', 'Invitation token is invalid.');
    }
    if (invite.status === 'accepted') {
      throw new AppError(409, 'INVITATION_ALREADY_ACCEPTED', 'Invitation was already accepted.');
    }
    if (invite.status === 'revoked' || invite.expiresAt <= new Date()) {
      throw new AppError(410, 'INVITATION_EXPIRED', 'Invitation has expired or been revoked.');
    }
    if (user.emailNormalized !== invite.emailNormalized) {
      throw new AppError(
        403,
        'INVITATION_EMAIL_MISMATCH',
        'This invitation belongs to a different email address.',
      );
    }

    const workspace = await this.workspaceRepo.findById(invite.workspaceId);
    if (!workspace) {
      throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace no longer exists.');
    }

    const session = this.mongoClient.startSession();
    try {
      await session.withTransaction(async () => {
        const accepted = await this.invitationRepo.markAcceptedAtomically(invite._id, session);
        if (!accepted) {
          throw new AppError(
            409,
            'INVITATION_ALREADY_ACCEPTED',
            'Invitation was already used or expired.',
          );
        }

        const existingMember = await this.membershipRepo.findByWorkspaceAndUser(
          workspace._id,
          user._id,
          session,
        );
        if (!existingMember) {
          await this.membershipRepo.create(
            {
              workspaceId: workspace._id,
              userId: user._id,
              role: invite.role,
              capabilities: [],
            },
            session,
          );
        }

        await this.notificationRepo.create(
          {
            workspaceId: workspace._id,
            userId: invite.invitedBy,
            type: 'member.joined',
            title: `${user.name} joined ${workspace.name}`,
            body: `${user.email} accepted the invitation as ${invite.role}.`,
            targetUrl: `/w/${workspace.slug}/team`,
          },
          session,
        );

        await this.auditRepo.record(
          {
            workspaceId: workspace._id,
            actorId: user._id,
            action: 'invitation.accepted',
            targetType: 'membership',
            targetId: user._id.toHexString(),
            metadata: { role: invite.role },
          },
          session,
        );
      });
    } finally {
      await session.endSession();
    }

    return { workspaceSlug: workspace.slug, role: invite.role };
  }
}
