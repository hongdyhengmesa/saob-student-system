import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { UserEntity } from '../../users/entities/user.entity'

export const QA_NOTIFICATION_TYPES = [
  'answer',
  'accepted',
  'verified',
] as const

/** In-app notification for a help hub event (answer, accept, verify). */
@Entity('qa_notifications')
@Index('idx_qa_notifications_user_read', ['user_id', 'is_read'])
@Index('idx_qa_notifications_question_id', ['question_id'])
export class QaNotification {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  user_id!: number

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: UserEntity

  @Column({ type: 'varchar', length: 20 })
  type!: string

  @Column({ type: 'int', nullable: true })
  question_id!: number | null

  @Column({ type: 'int', nullable: true })
  answer_id!: number | null

  @Column({ type: 'int', nullable: true })
  actor_user_id!: number | null

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'actor_user_id' })
  actor!: UserEntity | null

  @Column({ default: false })
  is_read!: boolean

  @CreateDateColumn()
  created_at!: Date
}
