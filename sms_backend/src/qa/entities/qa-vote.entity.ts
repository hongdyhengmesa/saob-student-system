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

export const QA_VOTE_TARGETS = ['question', 'answer'] as const

/** One upvote by a user on a question or answer. */
@Entity('qa_votes')
@Index('uq_qa_votes_target_user', ['target_type', 'target_id', 'user_id'], {
  unique: true,
})
@Index('idx_qa_votes_target', ['target_type', 'target_id'])
export class QaVote {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'varchar', length: 20 })
  target_type!: string

  @Column({ type: 'int' })
  target_id!: number

  @Column({ type: 'int' })
  user_id!: number

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: UserEntity

  @CreateDateColumn()
  created_at!: Date
}
