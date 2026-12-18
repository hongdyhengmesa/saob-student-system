import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  OneToMany,
} from 'typeorm'

import { Attendance } from '../../attendance/entities/attendance.entity'
import { Score } from '../../scores/entities/score.entity'

@Entity('students')
@Index('idx_students_class_status', ['class_id', 'status'])
@Index('idx_students_student_code', ['student_code'])
@Index('idx_students_email', ['email'])
export class Student {

  @PrimaryGeneratedColumn()
  id!: number

  @Column()
  student_code!: string

  @Column()
  first_name!: string

  @Column()
  last_name!: string

  @Column()
  gender!: string

  @Column()
  email!: string

  @Column()
  phone!: string

  @Column()
  address!: string

  // Compressed JPEG/PNG/WebP data URL uploaded from the enrollment form.
  // Null means no photo was provided; the UI falls back to initials.
  @Column('text', { nullable: true, default: null })
  photo_url!: string | null

  @Column()
  class_id!: number

  // Null means the student has not been graded yet — never treat it as 0.
  @Column('float', { nullable: true, default: null })
  gpa!: number | null

  @Column()
  status!: string

  @OneToMany(
  () => Attendance,
  attendance => attendance.student,
)
attendances!: Attendance[]

  @OneToMany(() => Score, (score) => score.student)
  scores!: Score[]

}