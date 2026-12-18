import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { Assessment } from './assessment.entity'
import { Question } from './question.entity'

/** Places a bank question in an assessment with the points it is worth there. */
@Entity('assessment_questions')
@Index('idx_assessment_questions_unique', ['assessment_id', 'question_id'], {
  unique: true,
})
export class AssessmentQuestion {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  assessment_id!: number

  @ManyToOne(() => Assessment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assessment_id' })
  assessment!: Assessment

  @Column({ type: 'int' })
  question_id!: number

  @ManyToOne(() => Question, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'question_id' })
  question!: Question

  @Column({ type: 'int', default: 1 })
  points!: number

  @Column({ type: 'int', default: 0 })
  sort_order!: number
}
