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

/** One ordered learning item inside a course. */
@Entity('lessons')
@Index('idx_lessons_course_id', ['course_id'])
export class Lesson {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  course_id!: number

  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course!: Course

  @Column()
  title!: string

  @Column({ type: 'text', nullable: true })
  summary!: string | null

  @Column({ type: 'varchar', length: 20, default: 'link' })
  type!: string

  @Column({ type: 'text', nullable: true })
  content_url!: string | null

  @Column({ type: 'text', nullable: true })
  body!: string | null

  @Column({ type: 'int', default: 0 })
  duration_minutes!: number

  @Column({ type: 'int', default: 0 })
  sort_order!: number

  @Column({ default: false })
  is_published!: boolean

  @CreateDateColumn()
  created_at!: Date
}
