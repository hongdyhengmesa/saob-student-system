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
import { Course } from './course.entity'

/** A student assignment to a course; at most one row per pair. */
@Entity('enrollments')
@Index('idx_enrollments_course_student', ['course_id', 'student_id'], {
  unique: true,
})
export class Enrollment {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  course_id!: number

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course!: Course

  @Column({ type: 'int' })
  student_id!: number

  @ManyToOne(() => Student, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student!: Student

  @Column({ type: 'varchar', length: 20, default: 'active' })
  status!: string

  @CreateDateColumn()
  enrolled_at!: Date
}
