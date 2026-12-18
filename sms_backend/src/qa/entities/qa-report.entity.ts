import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { UserEntity } from '../../users/entities/user.entity'

export const QA_REPORT_TARGETS = ['question', 'answer'] as const
export const QA_REPORT_REASONS = [
  'spam',
  'abuse',
  'off_topic',
  'wrong_answer',
  'other',
] as const
export const QA_REPORT_STATUSES = [
  'pending',
  'resolved',
  'dismissed',
] as const

/** A user report against a question or answer for staff review. */
@Entity('qa_reports')
@Index('uq_qa_reports_reporter_target', [
  'reporter_user_id',
  'target_type',
  'target_id',
], {
  unique: true,
})
@Index('idx_qa_reports_status', ['status'])
@Index('idx_qa_reports_target', ['target_type', 'target_id'])
export class QaReport {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  reporter_user_id!: number

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reporter_user_id' })
  reporter!: UserEntity

  @Column({ type: 'varchar', length: 20 })
  target_type!: string

  @Column({ type: 'int' })
  target_id!: number

  @Column({ type: 'varchar', length: 30 })
  reason!: string

  @Column({ type: 'text', nullable: true })
  details!: string | null

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status!: string

  @Column({ type: 'int', nullable: true })
  reviewed_by!: number | null

  @Column({ type: 'timestamptz', nullable: true })
  reviewed_at!: Date | null

  @CreateDateColumn()
  created_at!: Date

  @UpdateDateColumn()
  updated_at!: Date
}
