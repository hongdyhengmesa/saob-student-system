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
import { Assessment } from './assessment.entity'
import { Course } from './course.entity'

/** One course/class that received a published assessment. */
@Entity('assessment_assignments')
@Index('idx_assessment_assignments_assessment_course', ['assessment_id', 'course_id'], {
  unique: true,
})
export class AssessmentAssignment {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  assessment_id!: number

  @ManyToOne(() => Assessment, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assessment_id' })
  assessment!: Assessment

  @Column({ type: 'int' })
  course_id!: number

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course!: Course

  @Column({ type: 'int', nullable: true })
  assigned_by!: number | null

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assigned_by' })
  assignedBy!: UserEntity | null

  @CreateDateColumn()
  assigned_at!: Date
}
