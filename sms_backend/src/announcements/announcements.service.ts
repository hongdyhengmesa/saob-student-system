import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { Announcement } from './entities/announcement.entity';
import { AnnouncementRead } from './entities/announcement-read.entity';
import { CreateAnnouncementDto } from './dto/create-announcement.dto';
import { UpdateAnnouncementDto } from './dto/update-announcement.dto';

type FeedUser = { id: number; role_id?: number | null };

@Injectable()
export class AnnouncementsService {
  constructor(
    @InjectRepository(Announcement)
    private readonly announcementsRepository: Repository<Announcement>,
    @InjectRepository(AnnouncementRead)
    private readonly readsRepository: Repository<AnnouncementRead>,
  ) {}

  /** Admin list: everything, newest and pinned first. */
  async findAll() {
    return this.announcementsRepository.find({
      order: {
        is_pinned: 'DESC',
        created_at: 'DESC',
      },
    });
  }

  /**
   * Public list: only published announcements whose schedule (if any) is
   * currently active. Used by the landing page banner and news section.
   */
  async findPublic() {
    const now = new Date();

    const announcements = await this.announcementsRepository.find({
      where: { is_published: true },
      order: {
        is_pinned: 'DESC',
        created_at: 'DESC',
      },
    });

    return announcements.filter((announcement) => this.isActive(announcement, now));
  }

  /** In-app feed for the signed-in user (published + active + audience match). */
  async findFeed(user: FeedUser) {
    const now = new Date();
    const announcements = await this.announcementsRepository.find({
      where: { is_published: true },
      order: { is_pinned: 'DESC', created_at: 'DESC' },
    });

    const visible = announcements.filter(
      (a) => this.isActive(a, now) && this.matchesAudience(a, user),
    );
    const ids = visible.map((a) => a.id);
    const readSet = await this.readIdSet(user.id, ids);

    return visible.map((a) => ({ ...a, is_read: readSet.has(a.id) }));
  }

  async unreadCount(user: FeedUser) {
    const feed = await this.findFeed(user);
    return { count: feed.filter((a) => !a.is_read).length };
  }

  async markRead(id: number, user: FeedUser) {
    await this.findOne(id);
    const existing = await this.readsRepository.findOne({
      where: { announcement_id: id, user_id: user.id },
    });
    if (!existing) {
      await this.readsRepository.save(
        this.readsRepository.create({ announcement_id: id, user_id: user.id }),
      );
    }
    return { success: true };
  }

  async markAllRead(user: FeedUser) {
    const feed = await this.findFeed(user);
    const unreadIds = feed.filter((a) => !a.is_read).map((a) => a.id);

    // One bulk insert replaces the previous per-announcement find/save loop.
    // orIgnore preserves the unique (announcement_id, user_id) constraint.
    if (unreadIds.length > 0) {
      await this.readsRepository
        .createQueryBuilder()
        .insert()
        .into(AnnouncementRead)
        .values(
          unreadIds.map((announcement_id) => ({
            announcement_id,
            user_id: user.id,
          })),
        )
        .orIgnore()
        .execute();
    }

    return { success: true };
  }

  async findOne(id: number) {
    const announcement = await this.announcementsRepository.findOne({
      where: { id },
    });

    if (!announcement) {
      throw new NotFoundException(`Announcement with ID ${id} not found`);
    }

    return announcement;
  }

  async create(dto: CreateAnnouncementDto) {
    const announcement = this.announcementsRepository.create({
      ...dto,
      audience: dto.audience || 'all',
    });

    return this.announcementsRepository.save(announcement);
  }

  async update(id: number, dto: UpdateAnnouncementDto) {
    const announcement = await this.findOne(id);

    Object.assign(announcement, dto);

    return this.announcementsRepository.save(announcement);
  }

  async remove(id: number) {
    const announcement = await this.findOne(id);
    await this.readsRepository.delete({ announcement_id: id });
    await this.announcementsRepository.remove(announcement);

    return { message: 'Announcement deleted successfully' };
  }

  private isActive(announcement: Announcement, now: Date) {
    if (announcement.starts_at && new Date(announcement.starts_at) > now) {
      return false;
    }
    if (announcement.ends_at && new Date(announcement.ends_at) < now) {
      return false;
    }
    return true;
  }

  private matchesAudience(announcement: Announcement, user: FeedUser) {
    const audience = announcement.audience || 'all';
    if (audience === 'all') return true;
    const roleId = Number(user.role_id);
    if (audience === 'teachers') return roleId === 1 || roleId === 2 || roleId === 4;
    if (audience === 'students') return roleId === 5;
    return true;
  }

  private async readIdSet(userId: number, announcementIds: number[]) {
    if (!announcementIds.length) return new Set<number>();
    const rows = await this.readsRepository.find({
      where: { user_id: userId, announcement_id: In(announcementIds) },
      select: { announcement_id: true },
    });
    return new Set(rows.map((r) => r.announcement_id));
  }
}
