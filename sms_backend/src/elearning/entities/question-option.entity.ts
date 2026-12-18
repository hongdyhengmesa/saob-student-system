import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { Question } from './question.entity'

/** One selectable answer for a single- or multiple-choice question. */
@Entity('question_options')
@Index('idx_question_options_question_id', ['question_id'])
export class QuestionOption {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  question_id!: number

  @ManyToOne(() => Question, (question) => question.options, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'question_id' })
  question!: Question

  @Column({ type: 'text' })
  label!: string

  @Column({ default: false })
  is_correct!: boolean

  @Column({ type: 'int', default: 0 })
  sort_order!: number
}
