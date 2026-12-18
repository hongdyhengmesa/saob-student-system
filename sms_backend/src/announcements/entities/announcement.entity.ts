import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * A school announcement shown on the public landing page and editable from
 * Settings. Announcements can be scheduled (starts_at / ends_at) and
 * unpublished without being deleted.
 */
@Entity('announcements')
@Index('idx_announcements_published_pinned', [
  'is_published',
  'is_pinned',
  'created_at',
])
export class Announcement {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 200 })
  title!: string;

  @Column({ type: 'text', default: '' })
  message!: string;

  // Visual tone used by the UI: info | vacation | rest_day | event
  @Column({ length: 20, default: 'info' })
  type!: string;

  // Who can see this in the in-app feed: all | teachers | students
  @Column({ length: 20, default: 'all' })
  audience!: string;

  @Column({ default: true })
  is_published!: boolean;

  // Pinned announcements are shown first in the banner and news list.
  @Column({ default: false })
  is_pinned!: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  starts_at!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  ends_at!: Date | null;

  @Column({ length: 120, default: '' })
  link_label!: string;

  @Column({ length: 500, default: '' })
  link_url!: string;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;
}
