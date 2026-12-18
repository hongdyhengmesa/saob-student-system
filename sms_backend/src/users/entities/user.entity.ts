import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { Student } from '../../students/entities/student.entity'
import { Teacher } from '../../teachers/entities/teacher.entity'

export enum UserRole {
  ADMIN = 'admin',
  TEACHER = 'teacher',
  STAFF = 'staff',
  HEAD_TEACHER = 'head_teacher',
  STUDENT = 'student',
}

/** Stable numeric role ids stored in `users.role_id` and in JWT payloads. */
export enum RoleId {
  ADMIN = 1,
  TEACHER = 2,
  STAFF = 3,
  HEAD_TEACHER = 4,
  STUDENT = 5,
}

export const ROLE_LABELS: Record<number, UserRole> = {
  [RoleId.ADMIN]: UserRole.ADMIN,
  [RoleId.TEACHER]: UserRole.TEACHER,
  [RoleId.STAFF]: UserRole.STAFF,
  [RoleId.HEAD_TEACHER]: UserRole.HEAD_TEACHER,
  [RoleId.STUDENT]: UserRole.STUDENT,
}

@Entity('users')
export class UserEntity {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({
    unique: true,
  })
  username!: string

  @Column({
    unique: true,
  })
  email!: string

  // Never selected by default. Use an explicit addSelect when authenticating.
  @Column({
    select: false,
  })
  password!: string

  @Column({
    default: 1,
  })
  role_id!: number

  @Column({
    type: 'varchar',
    nullable: true,
  })
  full_name!: string | null

  @Column({
    default: 'Active',
  })
  status!: string

  // Optional link to the student record for accounts with the student role.
  @Column({ type: 'int', nullable: true })
  student_id!: number | null

  @ManyToOne(() => Student, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'student_id' })
  student!: Student | null

  // Optional link to the teacher record for accounts with the teacher role.
  @Column({ type: 'int', nullable: true })
  teacher_id!: number | null

  @ManyToOne(() => Teacher, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'teacher_id' })
  teacher!: Teacher | null

  @CreateDateColumn()
  created_at!: Date

  @UpdateDateColumn()
  updated_at!: Date
}
