import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm'

import { ClassEntity } from '../../classes/entities/class.entity'
import { Subject } from '../../subjects/entities/subject.entity'
import { Teacher } from '../../teachers/entities/teacher.entity'

/** A course offered in one semester/year, optionally scoped to a class. */
@Entity('courses')
@Index('idx_courses_subject_id', ['subject_id'])
export class Course {
  @PrimaryGeneratedColumn()
  id!: number

  @Column()
  title!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'int' })
  subject_id!: number

  @ManyToOne(() => Subject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subject_id' })
  subject!: Subject

  @Column({ type: 'int', nullable: true })
  class_id!: number | null

  @ManyToOne(() => ClassEntity, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'class_id' })
  class!: ClassEntity | null

  @Column({ type: 'int', nullable: true })
  teacher_id!: number | null

  @ManyToOne(() => Teacher, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'teacher_id' })
  teacher!: Teacher | null

  @Column({ type: 'int', default: 1 })
  semester!: number

  @Column({ type: 'int', default: () => 'EXTRACT(YEAR FROM CURRENT_DATE)' })
  year!: number

  @Column({ type: 'varchar', length: 20, default: 'draft' })
  status!: string

  @Column({ type: 'date', nullable: true })
  start_date!: string | null

  @Column({ type: 'date', nullable: true })
  end_date!: string | null

  @CreateDateColumn()
  created_at!: Date
}
