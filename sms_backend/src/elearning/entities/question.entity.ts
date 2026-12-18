import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { Course } from './course.entity'
import { QuestionOption } from './question-option.entity'

/** A reusable question in a course's question bank. */
@Entity('questions')
@Index('idx_questions_course_id', ['course_id'])
export class Question {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  course_id!: number

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course!: Course

  @Column({ type: 'varchar', length: 20, default: 'single_choice' })
  type!: string

  @Column({ type: 'text' })
  prompt!: string

  @Column({ type: 'text', nullable: true })
  expected_answer!: string | null

  /** Optional reference note (for example a formula) shown to students. */
  @Column({ type: 'text', nullable: true })
  formula_note!: string | null

  @Column({ type: 'text', nullable: true })
  explanation!: string | null

  @Column({ type: 'int', default: 1 })
  points!: number

  @Column({ default: true })
  is_active!: boolean

  @OneToMany(() => QuestionOption, (option) => option.question, {
    cascade: true,
  })
  options!: QuestionOption[]

  @CreateDateColumn()
  created_at!: Date
}
