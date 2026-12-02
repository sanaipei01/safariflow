import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';

const LATEST = 50;

export interface NotificationView {
  id: number;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

const toView = (item: Notification): NotificationView => ({
  id: item.id,
  title: item.title,
  message: item.message,
  read: item.readAt !== null,
  createdAt: item.createdAt,
});

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly repository: Repository<Notification>,
  ) {}

  /** Sends the same notification to each of the given users. */
  async notifyMany(
    userIds: number[],
    title: string,
    message: string,
  ): Promise<void> {
    if (!userIds.length) {
      return;
    }
    await this.repository.save(
      userIds.map((userId) =>
        this.repository.create({ userId, title, message, readAt: null }),
      ),
    );
  }

  /** A user's latest notifications, newest first. */
  async mine(userId: number): Promise<NotificationView[]> {
    const items = await this.repository.find({
      where: { userId },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: LATEST,
    });
    return items.map(toView);
  }

  async markRead(userId: number, id: number): Promise<void> {
    const item = await this.repository.findOneBy({ id, userId });
    if (!item) {
      throw new NotFoundException('Notification not found');
    }
    item.readAt ??= new Date();
    await this.repository.save(item);
  }

  async markAllRead(userId: number): Promise<void> {
    await this.repository.update(
      { userId, readAt: IsNull() },
      { readAt: new Date() },
    );
  }
}