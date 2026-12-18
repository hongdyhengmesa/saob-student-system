import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  CreateDateColumn,
} from 'typeorm'

import { ClassEntity } from '../../classes/entities/class.entity'
import { Subject } from '../../subjects/entities/subject.entity'
import { Teacher } from '../../teachers/entities/teacher.entity'

/**
 * One weekly timetable slot: a class has a subject in a one-hour period on a
 * school day (Monday = 1 ... Saturday = 6, period 1 = 07:00 ... 7 = 16:00).
 */
@Entity('schedules')
@Index('idx_schedules_class_slot', ['classId', 'weekday', 'periodId'], {
  unique: true,
})
@Index('idx_schedules_slot', ['weekday', 'periodId'])
export class Schedule {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int' })
  classId!: number

  @ManyToOne(() => ClassEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'classId' })
  class!: ClassEntity

  @Column({ type: 'int' })
  subjectId!: number

  @ManyToOne(() => Subject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subjectId' })
  subject!: Subject

  // Optional: not every school assigns a teacher to every timetable slot.
  @Column({ type: 'int', nullable: true })
  teacherId!: number | null

  @ManyToOne(() => Teacher, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'teacherId' })
  teacher!: Teacher | null

  // 1 = Monday ... 6 = Saturday
  @Column({ type: 'int' })
  weekday!: number

  // 1 = 07:00-08:00 ... 7 = 16:00-17:00
  @Column({ type: 'int' })
  periodId!: number

  @CreateDateColumn()
  created_at!: Date
}
