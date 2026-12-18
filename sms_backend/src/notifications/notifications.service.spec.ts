import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { In } from 'typeorm';

import { UserEntity } from '../users/entities/user.entity';
import { Notification } from './entities/notification.entity';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let notificationRepository: {
    create: jest.Mock;
    save: jest.Mock;
    findAndCount: jest.Mock;
    count: jest.Mock;
    findOne: jest.Mock;
    update: jest.Mock;
  };
  let userRepository: {
    find: jest.Mock;
    findOne: jest.Mock;
  };

  beforeEach(async () => {
    notificationRepository = {
      create: jest.fn((data) => ({ id: 1, ...data })),
      save: jest.fn(async (entity) => entity),
      findAndCount: jest.fn().mockResolvedValue([[], 0]),
      count: jest.fn().mockResolvedValue(0),
      findOne: jest.fn(),
      update: jest.fn().mockResolvedValue({ affected: 0 }),
    };

    userRepository = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue(null),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: getRepositoryToken(Notification),
          useValue: notificationRepository,
        },
        { provide: getRepositoryToken(UserEntity), useValue: userRepository },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('lists notifications with pagination and unread meta', async () => {
    notificationRepository.findAndCount.mockResolvedValue([
      [{ id: 2, type: 'score_created', is_read: false }],
      3,
    ]);
    notificationRepository.count.mockResolvedValue(2);

    const result = await service.findForUser(7, { page: 2, limit: 1 });

    expect(notificationRepository.findAndCount).toHaveBeenCalledWith({
      where: { user_id: 7 },
      order: { created_at: 'DESC', id: 'DESC' },
      skip: 1,
      take: 1,
    });
    expect(result).toEqual({
      data: [{ id: 2, type: 'score_created', is_read: false }],
      meta: { total: 3, page: 2, limit: 1, totalPages: 3, unread: 2 },
    });
  });

  it('applies unreadOnly filter and clamps limit to 50', async () => {
    notificationRepository.findAndCount.mockResolvedValue([[], 0]);
    notificationRepository.count.mockResolvedValue(0);

    await service.findForUser(7, { page: 1, limit: 999, unreadOnly: true });

    expect(notificationRepository.findAndCount).toHaveBeenCalledWith({
      where: { user_id: 7, is_read: false },
      order: { created_at: 'DESC', id: 'DESC' },
      skip: 0,
      take: 50,
    });
  });

  it('returns unread count', async () => {
    notificationRepository.count.mockResolvedValue(4);

    await expect(service.unreadCount(9)).resolves.toEqual({ count: 4 });
    expect(notificationRepository.count).toHaveBeenCalledWith({
      where: { user_id: 9, is_read: false },
    });
  });

  it('throws 404 when marking a foreign or missing notification', async () => {
    notificationRepository.findOne.mockResolvedValue(null);

    await expect(service.markRead(99, 7)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(notificationRepository.findOne).toHaveBeenCalledWith({
      where: { id: 99, user_id: 7 },
    });
  });

  it('marks a notification read idempotently', async () => {
    const row = { id: 5, user_id: 7, is_read: true };
    notificationRepository.findOne.mockResolvedValue(row);

    await expect(service.markRead(5, 7)).resolves.toEqual({ success: true });
    expect(notificationRepository.save).not.toHaveBeenCalled();

    row.is_read = false;
    await expect(service.markRead(5, 7)).resolves.toEqual({ success: true });
    expect(notificationRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ id: 5, is_read: true }),
    );
  });

  it('marks all unread rows as read and returns updated count', async () => {
    notificationRepository.update.mockResolvedValue({ affected: 3 });

    await expect(service.markAllRead(7)).resolves.toEqual({
      success: true,
      updated: 3,
    });
    expect(notificationRepository.update).toHaveBeenCalledWith(
      { user_id: 7, is_read: false },
      { is_read: true },
    );
  });

  it('notifies active users by role', async () => {
    userRepository.find.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    notificationRepository.save.mockResolvedValue([]);

    const count = await service.notifyUsersByRole([1, 2, 3, 4], {
      type: 'student_enrolled',
      title: 'New student enrolled',
      body: 'Sokha Chan joined the school.',
      link: '/students',
      data: { student_id: 10 },
    });

    expect(userRepository.find).toHaveBeenCalledWith({
      where: { role_id: In([1, 2, 3, 4]), status: 'Active' },
      select: { id: true },
    });
    expect(notificationRepository.create).toHaveBeenCalledTimes(2);
    expect(notificationRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ user_id: 1, type: 'student_enrolled' }),
        expect.objectContaining({ user_id: 2, type: 'student_enrolled' }),
      ]),
    );
    expect(count).toBe(2);
  });

  it('does not notify the user who triggered the event', async () => {
    userRepository.find.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    notificationRepository.save.mockResolvedValue([]);

    const count = await service.notifyUsersByRole(
      [1, 2, 3, 4],
      {
        type: 'student_enrolled',
        title: 'New student enrolled',
      },
      1,
    );

    expect(notificationRepository.create).toHaveBeenCalledTimes(1);
    expect(notificationRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ user_id: 2, type: 'student_enrolled' }),
      ]),
    );
    expect(notificationRepository.save).not.toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ user_id: 1 }),
      ]),
    );
    expect(count).toBe(1);
  });

  it('notifies the linked student user and no-ops for null/missing', async () => {
    await expect(
      service.notifyStudent(null, {
        type: 'score_created',
        title: 'New score available',
      }),
    ).resolves.toBe(0);
    expect(userRepository.findOne).not.toHaveBeenCalled();

    userRepository.findOne.mockResolvedValueOnce(null);
    await expect(
      service.notifyStudent(55, {
        type: 'score_created',
        title: 'New score available',
      }),
    ).resolves.toBe(0);

    userRepository.findOne.mockResolvedValueOnce({ id: 9 });
    notificationRepository.save.mockResolvedValue({ id: 1 });

    await expect(
      service.notifyStudent(55, {
        type: 'score_created',
        title: 'New score available',
        body: 'Your result for month 5 / 2026 has been recorded.',
        link: '/my-results',
        data: { score_id: 34, month: 5, year: 2026 },
      }),
    ).resolves.toBe(1);

    expect(userRepository.findOne).toHaveBeenCalledWith({
      where: { student_id: 55, status: 'Active' },
      select: { id: true },
    });
    expect(notificationRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 9,
        type: 'score_created',
        link: '/my-results',
        is_read: false,
      }),
    );
  });
});
