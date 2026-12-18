import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { Student } from '../../students/entities/student.entity'
import { Lesson } from './lesson.entity'

/** Per-student state for one lesson; at most one row per pair. */
@Entity('lesson_progress')
@Index('idx_lesson_progress_student_lesson', ['student_id', 'lesson_id'], {
  unique: true,
})
export class LessonProgress {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  student_id!: number

  @ManyToOne(() => Student, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student!: Student

  @Column({ type: 'int' })
  lesson_id!: number

  @ManyToOne(() => Lesson, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lesson_id' })
  lesson!: Lesson

  @Column({ default: false })
  completed!: boolean

  @Column({ type: 'timestamptz', nullable: true })
  completed_at!: Date | null

  @Column({ type: 'int', default: 0 })
  seconds_watched!: number

  @UpdateDateColumn()
  updated_at!: Date
}
