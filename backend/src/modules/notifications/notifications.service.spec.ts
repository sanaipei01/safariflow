import { NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let items: Notification[];
  let service: NotificationsService;

  beforeEach(() => {
    items = [];

    // A minimal in-memory stand-in for the TypeORM repository.
    const repository = {
      create: (data: Partial<Notification>) =>
        ({ createdAt: new Date(), ...data }) as Notification,
      save: async (saved: Notification[] | Notification) => {
        for (const item of [saved].flat()) {
          if (!item.id) {
            item.id = items.length + 1;
            items.push(item);
          }
        }
        return saved;
      },
      find: async ({ where }: { where: { userId: number } }) =>
        items.filter((item) => item.userId === where.userId).reverse(),
      findOneBy: async ({ id, userId }: { id: number; userId: number }) =>
        items.find((item) => item.id === id && item.userId === userId) ?? null,
      update: async (where: { userId: number }, change: { readAt: Date }) => {
        items
          .filter((item) => item.userId === where.userId && !item.readAt)
          .forEach((item) => Object.assign(item, change));
      },
    } as unknown as Repository<Notification>;

    service = new NotificationsService(repository);
  });

  it('sends one notification to each user', async () => {
    await service.notifyMany([1, 2], 'Matatu at Thika', 'KDA 123A arrived');

    expect(items.map((item) => item.userId)).toEqual([1, 2]);
  });

  it('does nothing when there is nobody to tell', async () => {
    await service.notifyMany([], 'Title', 'Message');

    expect(items).toHaveLength(0);
  });

  it("lists a user's own notifications, newest first, as unread", async () => {
    await service.notifyMany([1], 'First', 'a');
    await service.notifyMany([2], 'Other', 'b');
    await service.notifyMany([1], 'Second', 'c');

    const mine = await service.mine(1);

    expect(mine.map((item) => item.title)).toEqual(['Second', 'First']);
    expect(mine[0].read).toBe(false);
  });

  it('marks one notification as read, and only for its owner', async () => {
    await service.notifyMany([1], 'First', 'a');

    await expect(service.markRead(2, 1)).rejects.toThrow(NotFoundException);
    await service.markRead(1, 1);

    expect((await service.mine(1))[0].read).toBe(true);
  });

  it("marks all of a user's notifications as read", async () => {
    await service.notifyMany([1], 'First', 'a');
    await service.notifyMany([1], 'Second', 'b');

    await service.markAllRead(1);

    expect((await service.mine(1)).every((item) => item.read)).toBe(true);
  });
});