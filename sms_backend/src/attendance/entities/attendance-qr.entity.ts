import { Column, Entity, PrimaryColumn } from 'typeorm'

// Rotation replaces the previous token for this teacher and lesson.
@Entity('attendance_qr')
export class AttendanceQr {
  @PrimaryColumn()
  issuerId!: number

  @PrimaryColumn()
  classId!: number

  @PrimaryColumn()
  subjectId!: number

  @Column({ length: 64 })
  digest!: string

  @Column({ type: 'timestamptz' })
  expiresAt!: Date
}
