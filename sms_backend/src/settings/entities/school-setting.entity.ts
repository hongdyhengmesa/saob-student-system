import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

@Entity('school_settings')
export class SchoolSetting {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ default: 'EduCore School' })
  school_name!: string

  @Column({ default: '' })
  principal!: string

  @Column({ default: '' })
  email!: string

  @Column({ default: '' })
  phone!: string

  @Column({ default: '' })
  address!: string

  @Column({ default: '' })
  academic_year!: string

  @Column({ default: '' })
  semester!: string

  @Column({ default: 'A-F' })
  grading_scale!: string

  @Column({ default: '' })
  school_motto!: string

  // Timezone used to decide what "today" and "now" mean for attendance.
  @Column({ default: 'Asia/Phnom_Penh' })
  timezone!: string

  // Check-ins after this time are marked late (24h HH:mm).
  @Column({ default: '09:00' })
  late_after!: string

  // Daily check-in window, shown on the public check-in page.
  @Column({ default: '06:00' })
  attendance_open!: string

  @Column({ default: '18:00' })
  attendance_close!: string

  @Column({ type: 'date', nullable: true })
  semester_start!: string | null

  @Column({ type: 'date', nullable: true })
  semester_end!: string | null

  @CreateDateColumn()
  created_at!: Date

  @UpdateDateColumn()
  updated_at!: Date
}
