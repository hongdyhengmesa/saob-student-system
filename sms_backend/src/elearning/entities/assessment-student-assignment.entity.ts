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
import { UserEntity } from '../../users/entities/user.entity'
import { Assessment } from './assessment.entity'

/** Assigns an assessment (typically an assignment) to a specific student. */
@Entity('assessment_student_assignments')
@Index(
  'idx_assessment_student_assignments_unique',
  ['assessment_id', 'student_id'],
  { unique: true },
)
export class AssessmentStudentAssignment {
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

  @Column({ type: 'int', nullable: true })
  assigned_by!: number | null

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assigned_by' })
  assignedBy!: UserEntity | null

  @CreateDateColumn()
  assigned_at!: Date
}
