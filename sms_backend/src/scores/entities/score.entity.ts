import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm'

import { Student } from '../../students/entities/student.entity'

@Entity('scores')
@Index('idx_scores_period', ['year', 'month', 'class_name'])
@Index('idx_scores_student', ['student_id'])
export class Score {
  @PrimaryGeneratedColumn()
  id!: number

  // ======================
  // STUDENT
  // ======================

  // Nullable so name-only rows created before this relation existed keep
  // working. Deleting a student keeps its historical scores.
  @Column({ type: 'int', nullable: true })
  student_id!: number | null

  @ManyToOne(() => Student, (student) => student.scores, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'student_id' })
  student!: Student | null

  @Column()
  student_name!: string

  @Column()
  class_name!: string

  @Column()
  gender!: string

  // ======================
  // PERIOD
  // ======================

  // 1 - 12
  @Column({
    type: 'int',
    default: 1,
  })
  month!: number

  // Always derived from the month:
  // Semester 1 = January - June, Semester 2 = July - December
  @Column({
    type: 'int',
    default: 1,
  })
  semester!: number

  @Column({
    type: 'int',
    default: () => 'EXTRACT(YEAR FROM CURRENT_DATE)',
  })
  year!: number

  // ======================
  // SUBJECTS
  // ======================

  // 100 MARKS in grades 7, 8 and 9, 50 in other grades
  @Column({
    type: 'float',
    default: 0,
  })
  math!: number

  // 100 MARKS in grades 7, 8 and 9, 50 in other grades
  @Column({
    type: 'float',
    default: 0,
  })
  khmer!: number

  // 50 MARKS — every grade
  @Column({
    type: 'float',
    default: 0,
  })
  physics!: number

  @Column({
    type: 'float',
    default: 0,
  })
  chemistry!: number

  // Biology, Geography, History and Chemistry: 35 MARKS in Grade 9, 50 in other grades.
  @Column({
    type: 'float',
    default: 0,
  })
  biology!: number

  @Column({
    type: 'float',
    default: 0,
  })
  geography!: number

  @Column({
    type: 'float',
    default: 0,
  })
  history!: number

  @Column({
    type: 'float',
    default: 0,
  })
  english!: number

  // ======================
  // RESULT
  // ======================

  @Column({
    type: 'float',
    default: 0,
  })
  total!: number

  @Column({
    type: 'float',
    default: 0,
  })
  average!: number

  @Column({
    default: 'F',
  })
  grade!: string

  // Rank within the same class, month and year
  @Column({
    default: '-',
  })
  rank!: string

  @CreateDateColumn()
  created_at!: Date
}
