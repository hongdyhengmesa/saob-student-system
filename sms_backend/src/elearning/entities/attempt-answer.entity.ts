import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { AssessmentAttempt } from './assessment-attempt.entity'
import { Question } from './question.entity'
import { QuestionOption } from './question-option.entity'

/** A student's answer to one question in one attempt. */
@Entity('attempt_answers')
@Index('idx_attempt_answers_unique', ['attempt_id', 'question_id'], {
  unique: true,
})
export class AttemptAnswer {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  attempt_id!: number

  @ManyToOne(() => AssessmentAttempt, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attempt_id' })
  attempt!: AssessmentAttempt

  @Column({ type: 'int' })
  question_id!: number

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question!: Question

  @Column({ type: 'int', nullable: true })
  selected_option_id!: number | null

  @ManyToOne(() => QuestionOption, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'selected_option_id' })
  selected_option!: QuestionOption | null

  /** Ordered ids for multiple-choice answers; null for other question types. */
  @Column({ type: 'jsonb', nullable: true })
  selected_option_ids!: number[] | null

  @Column({ type: 'text', nullable: true })
  answer_text!: string | null

  @Column({ default: false })
  graded!: boolean

  @Column({ type: 'int', default: 0 })
  points_earned!: number
}
