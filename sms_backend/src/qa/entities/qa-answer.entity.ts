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

import { QaQuestion } from './qa-question.entity'

/** A peer or teacher answer to a student question. */
@Entity('qa_answers')
@Index('idx_qa_answers_question_id', ['question_id'])
@Index('idx_qa_answers_author_user_id', ['author_user_id'])
export class QaAnswer {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  question_id!: number

  @ManyToOne(() => QaQuestion, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question!: QaQuestion

  @Column({ type: 'int' })
  author_user_id!: number

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_user_id' })
  author!: UserEntity

  @Column({ type: 'text' })
  body!: string

  @Column({ default: false })
  is_accepted!: boolean

  @Column({ type: 'int', default: 0 })
  vote_count!: number

  /** A teacher, head teacher or admin confirmed this answer is correct. */
  @Column({ default: false })
  is_verified!: boolean

  @Column({ type: 'int', nullable: true })
  verified_by!: number | null

  @Column({ type: 'timestamptz', nullable: true })
  verified_at!: Date | null

  /** Staff moderation flag; hidden content stays in the database. */
  @Column({ default: false })
  is_hidden!: boolean

  @Column({ type: 'int', nullable: true })
  hidden_by!: number | null

  @Column({ type: 'varchar', length: 255, nullable: true })
  hidden_reason!: string | null

  @CreateDateColumn()
  created_at!: Date

  @UpdateDateColumn()
  updated_at!: Date
}
