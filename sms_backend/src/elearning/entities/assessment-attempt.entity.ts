import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { Student } from '../../students/entities/student.entity'
import { Assessment } from './assessment.entity'

/** One student's attempt at an assessment. */
@Entity('assessment_attempts')
@Index('idx_attempts_assessment_student_number', [
  'assessment_id',
  'student_id',
  'attempt_number',
], { unique: true })
@Index('idx_attempts_student_id', ['student_id'])
export class AssessmentAttempt {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  assessment_id!: number

  @ManyToOne(() => Assessment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assessment_id' })
  assessment!: Assessment

  @Column({ type: 'int' })
  student_id!: number

  @ManyToOne(() => Student, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student!: Student

  @Column({ type: 'int', default: 1 })
  attempt_number!: number

  @Column({ type: 'varchar', length: 20, default: 'in_progress' })
  status!: string

  @CreateDateColumn()
  started_at!: Date

  @Column({ type: 'timestamptz', nullable: true })
  expires_at!: Date | null

  @Column({ type: 'timestamptz', nullable: true })
  submitted_at!: Date | null

  @Column({ type: 'int', nullable: true })
  score!: number | null

  @Column({ type: 'int', nullable: true })
  max_score!: number | null

  @Column({ default: false })
  passed!: boolean

  /** Stored question ID order for this attempt (used when questions are randomized). */
  @Column({ type: 'jsonb', nullable: true })
  question_order!: number[] | null

  /** Student file submission for assignment-type assessments. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  submission_file_url!: string | null

  @Column({ type: 'varchar', length: 255, nullable: true })
  submission_file_name!: string | null
}
