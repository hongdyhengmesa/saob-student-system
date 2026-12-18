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

import { ClassEntity } from '../../classes/entities/class.entity'
import { Course } from '../../elearning/entities/course.entity'
import { Lesson } from '../../elearning/entities/lesson.entity'
import { Student } from '../../students/entities/student.entity'
import { Subject } from '../../subjects/entities/subject.entity'

export const QA_QUESTION_STATUSES = [
  'open',
  'answered',
  'resolved',
  'closed',
] as const

/** A student question in the study help hub. */
@Entity('qa_questions')
@Index('idx_qa_questions_class_id', ['class_id'])
@Index('idx_qa_questions_subject_id', ['subject_id'])
@Index('idx_qa_questions_student_id', ['student_id'])
@Index('idx_qa_questions_last_activity_at', ['last_activity_at'])
export class QaQuestion {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  student_id!: number

  @ManyToOne(() => Student, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'student_id' })
  student!: Student

  @Column({ type: 'int' })
  class_id!: number

  @ManyToOne(() => ClassEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'class_id' })
  studentClass!: ClassEntity

  @Column({ type: 'int' })
  subject_id!: number

  @ManyToOne(() => Subject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subject_id' })
  subject!: Subject

  @Column({ type: 'int', nullable: true })
  course_id!: number | null

  @ManyToOne(() => Course, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'course_id' })
  course!: Course | null

  @Column({ type: 'int', nullable: true })
  lesson_id!: number | null

  @ManyToOne(() => Lesson, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'lesson_id' })
  lesson!: Lesson | null

  @Column({ type: 'varchar', length: 200 })
  title!: string

  @Column({ type: 'text' })
  body!: string

  @Column({ type: 'varchar', length: 20, default: 'open' })
  status!: string

  /** The answer the asker marked as helpful, if any. */
  @Column({ type: 'int', nullable: true })
  accepted_answer_id!: number | null

  @Column({ type: 'int', default: 0 })
  answer_count!: number

  @Column({ type: 'int', default: 0 })
  vote_count!: number

  @Column({ type: 'int', default: 0 })
  view_count!: number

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

  @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  last_activity_at!: Date
}
