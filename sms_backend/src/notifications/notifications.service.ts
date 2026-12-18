import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { UserEntity } from '../users/entities/user.entity';
import { ListNotificationsQueryDto } from './dto/list-notifications-query.dto';
import { Notification } from './entities/notification.entity';

export type NotificationPayload = {
  type: string;
  title: string;
  body?: string | null;
  link?: string | null;
  data?: Record<string, unknown> | null;
};

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
  ) {}

  async create(data: { userId: number } & NotificationPayload) {
    const row = this.notificationRepository.create({
      user_id: data.userId,
      type: data.type,
      title: data.title,
      body: data.body ?? null,
      link: data.link ?? null,
      data: data.data ?? null,
      is_read: false,
    });

    return this.notificationRepository.save(row);
  }

  /** Insert one notification for a specific user. Returns 1 if created, 0 if skipped. */
  async notifyUser(
    userId: number | null | undefined,
    payload: NotificationPayload,
  ) {
    if (userId == null) return 0;

    await this.create({ userId, ...payload });
    return 1;
  }

  async notifyUsersByRole(
    roleIds: number[],
    payload: NotificationPayload,
    excludeUserId?: number | null,
  ) {
    if (!roleIds.length) return 0;

    const users = await this.userRepository.find({
      where: { role_id: In(roleIds), status: 'Active' },
      select: { id: true },
    });

    // The user who triggered the action must not be notified about it.
    const recipients = users.filter((user) => user.id !== excludeUserId);

    if (!recipients.length) return 0;

    const rows = recipients.map((user) =>
      this.notificationRepository.create({
        user_id: user.id,
        type: payload.type,
        title: payload.title,
        body: payload.body ?? null,
        link: payload.link ?? null,
        data: payload.data ?? null,
        is_read: false,
      }),
    );

    await this.notificationRepository.save(rows);
    return rows.length;
  }

  async notifyStudent(
    studentId: number | null | undefined,
    payload: NotificationPayload,
  ) {
    if (studentId == null) return 0;

    const user = await this.userRepository.findOne({
      where: { student_id: studentId, status: 'Active' },
      select: { id: true },
    });

    if (!user) return 0;

    await this.create({ userId: user.id, ...payload });
    return 1;
  }

  async findForUser(userId: number, query: ListNotificationsQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 50);
    const unreadOnly = query.unreadOnly === true;

    const where = unreadOnly
      ? { user_id: userId, is_read: false }
      : { user_id: userId };

    // Run list + unread count together to cut response latency under load.
    const [[data, total], unread] = await Promise.all([
      this.notificationRepository.findAndCount({
        where,
        order: { created_at: 'DESC', id: 'DESC' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.notificationRepository.count({
        where: { user_id: userId, is_read: false },
      }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        unread,
      },
    };
  }

  async unreadCount(userId: number) {
    const count = await this.notificationRepository.count({
      where: { user_id: userId, is_read: false },
    });

    return { count };
  }

  async markRead(id: number, userId: number) {
    const notification = await this.notificationRepository.findOne({
      where: { id, user_id: userId },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    if (!notification.is_read) {
      notification.is_read = true;
      await this.notificationRepository.save(notification);
    }

    return { success: true };
  }

  async markAllRead(userId: number) {
    const result = await this.notificationRepository.update(
      { user_id: userId, is_read: false },
      { is_read: true },
    );

    return { success: true, updated: result.affected ?? 0 };
  }
}
