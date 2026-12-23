import { NextFunction, Request, Response } from "express";
import { ObjectId } from "mongodb";
import { updateNotificationRequestSchema } from "@flowmate/contracts";
import { NotificationService } from "../services/notification.service.js";

export class NotificationController {
  constructor(private readonly notificationService: NotificationService) { }

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.notificationService.list(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };


  markRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      updateNotificationRequestSchema.parse(req.body);
      const data = await this.notificationService.markRead(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  markAllRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.notificationService.markAllRead(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };
}