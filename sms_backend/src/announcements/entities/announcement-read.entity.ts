import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';

@Entity('announcement_reads')
@Unique('UQ_announcement_read', ['announcement_id', 'user_id'])
export class AnnouncementRead {
  @PrimaryGeneratedColumn()
  id!: number;

  @Index()
  @Column({ type: 'int' })
  announcement_id!: number;

  @Index()
  @Column({ type: 'int' })
  user_id!: number;

  @CreateDateColumn()
  read_at!: Date;
}
