import { ObjectId } from 'mongodb';
import type { NotificationDto } from '@flowmate/contracts';
import { AppError } from '../middleware/errorHandler.js';
import {
  NotificationRepository,
  toNotificationDto,
} from '../repositories/notification.repo.js';

export class NotificationService {
  constructor(private readonly notificationRepo: NotificationRepository) { }

  async list(
    workspaceId: ObjectId,
    userId: ObjectId,
  ): Promise<{ items: NotificationDto[]; unreadCount: number }> {
    const [docs, unreadCount] = await Promise.all([
      this.notificationRepo.listForUserInWorkspace(workspaceId, userId),
      this.notificationRepo.countUnread(workspaceId, userId),
    ]);
    return { items: docs.map(toNotificationDto), unreadCount };
  }

  async markRead(
    workspaceId: ObjectId,
    userId: ObjectId,
    notificationIdRaw: string,
  ): Promise<NotificationDto> {
    if (!ObjectId.isValid(notificationIdRaw)) {
      throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
    }
    const updated = await this.notificationRepo.markRead(
      workspaceId,
      userId,
      new ObjectId(notificationIdRaw),
    );
    if (!updated) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
    return toNotificationDto(updated);
  }

  async markAllRead(workspaceId: ObjectId, userId: ObjectId): Promise<{ updated: number }> {
    const updated = await this.notificationRepo.markAllRead(workspaceId, userId);
    return { updated };
  }
}
