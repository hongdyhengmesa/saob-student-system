import { Test, TestingModule } from '@nestjs/testing';

import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

describe('NotificationsController', () => {
  let controller: NotificationsController;
  let service: {
    findForUser: jest.Mock;
    unreadCount: jest.Mock;
    markRead: jest.Mock;
    markAllRead: jest.Mock;
  };

  beforeEach(async () => {
    service = {
      findForUser: jest.fn().mockResolvedValue({ data: [], meta: {} }),
      unreadCount: jest.fn().mockResolvedValue({ count: 0 }),
      markRead: jest.fn().mockResolvedValue({ success: true }),
      markAllRead: jest.fn().mockResolvedValue({ success: true, updated: 0 }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [{ provide: NotificationsService, useValue: service }],
    }).compile();

    controller = module.get<NotificationsController>(NotificationsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('lists notifications for the signed-in user', async () => {
    const query = { page: 1, limit: 20, unreadOnly: true };

    await controller.findForUser({ user: { id: 7 } } as any, query as any);

    expect(service.findForUser).toHaveBeenCalledWith(7, query);
  });

  it('returns unread count for the signed-in user', async () => {
    await controller.unreadCount({ user: { id: 7 } } as any);

    expect(service.unreadCount).toHaveBeenCalledWith(7);
  });

  it('marks one notification as read for the signed-in user', async () => {
    await controller.markRead(5, { user: { id: 7 } } as any);

    expect(service.markRead).toHaveBeenCalledWith(5, 7);
  });

  it('marks all notifications as read for the signed-in user', async () => {
    await controller.markAllRead({ user: { id: 7 } } as any);

    expect(service.markAllRead).toHaveBeenCalledWith(7);
  });
});
