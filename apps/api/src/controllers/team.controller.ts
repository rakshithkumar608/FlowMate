import { NextFunction, Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import {
  acceptInvitationRequestSchema,
  createInvitationRequestSchema,
  updateMembershipRequestSchema,
} from '@flowmate/contracts';
import { InvitationService } from '../services/invitation.service.js';

export class TeamController {
  constructor(private readonly invitationService: InvitationService) { }

  listMembers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.invitationService.listMembers(req.tenant!.workspace._id);
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  updateMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = updateMembershipRequestSchema.parse(req.body);
      const data = await this.invitationService.updateMember(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
        payload,
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  removeMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.invitationService.removeMember(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
      );
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  listInvitations = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.invitationService.listInvitations(req.tenant!.workspace._id);
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  createInvitation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = createInvitationRequestSchema.parse(req.body);
      const data = await this.invitationService.createInvitation(
        req.tenant!.workspace,
        new ObjectId(req.auth!.userId),
        payload,
      );
      res.status(201).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  resendInvitation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.invitationService.resendInvitation(
        req.tenant!.workspace,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  revokeInvitation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.invitationService.revokeInvitation(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
      );
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  acceptInvitation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = acceptInvitationRequestSchema.parse(req.body);
      const data = await this.invitationService.acceptInvitation(
        new ObjectId(req.auth!.userId),
        payload.token,
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };
}
