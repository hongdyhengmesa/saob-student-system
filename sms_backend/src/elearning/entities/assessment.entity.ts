import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { Course } from './course.entity'

/** A quiz, timed exam or teacher-assigned assignment from the course bank. */
@Entity('assessments')
@Index('idx_assessments_course_id', ['course_id'])
export class Assessment {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  course_id!: number

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course!: Course

  @Column({ type: 'varchar', length: 20, default: 'quiz' })
  kind!: string

  @Column()
  title!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  /** Single-day date for exams/quizzes (exam is just one day). */
  @Column({ type: 'date', nullable: true })
  exam_date!: string | null

  @Column({ type: 'timestamptz', nullable: true })
  starts_at!: Date | null

  @Column({ type: 'timestamptz', nullable: true })
  ends_at!: Date | null

  /** Optional open window in days, counted from the relevant assignment time. */
  @Column({ type: 'int', nullable: true })
  open_days!: number | null

  @Column({ type: 'int', nullable: true })
  duration_minutes!: number | null

  @Column({ type: 'int', nullable: true })
  passing_score!: number | null

  @Column({ type: 'int', nullable: true })
  max_attempts!: number | null

  @Column({ default: false })
  is_published!: boolean

  /** Shuffle question order for each student attempt. */
  @Column({ default: false })
  randomize_questions!: boolean

  /** When false, students cannot see numeric scores/points for this assessment. */
  @Column({ default: true })
  show_score!: boolean

  /** When the teacher last published this item; drives assignment open_days. */
  @Column({ type: 'timestamptz', nullable: true })
  published_at!: Date | null

  /** Optional attachment for assignment instructions (file URL). */
  @Column({ type: 'varchar', length: 500, nullable: true })
  attachment_url!: string | null

  @Column({ type: 'varchar', length: 255, nullable: true })
  attachment_name!: string | null

  @CreateDateColumn()
  created_at!: Date
}
