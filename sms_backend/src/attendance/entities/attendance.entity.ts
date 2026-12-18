import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm'
import { Student } from '../../students/entities/student.entity'
import { Subject } from '../../subjects/entities/subject.entity'

@Entity('attendance')
export class Attendance {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'date' })
  date!: string

  @Column({
    type: 'varchar',
    length: 20,
    default: 'absent',
  })
  status!: string

  @Column({ 
    type: 'varchar',  // Explicitly specify varchar type
    length: 20,
    nullable: true,
    default: null
  })
  checkInTime!: string | null

  // Attendance belongs to the student: remove it with the student so a
  // delete never fails on the foreign key.
  @ManyToOne(() => Student, (student) => student.attendances, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'studentId' })
  student!: Student

  // Nullable so older, subject-less records remain valid. A student can have
  // one attendance record per date per subject.
  @ManyToOne(() => Subject, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'subjectId' })
  subject!: Subject | null
}