import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm'

@Entity('classes')
export class ClassEntity {

  @PrimaryGeneratedColumn()
  id!: number

  @Column()
  name!: string

  @Column()
  grade_level!: string

  @Column({
    nullable: true,
  })
  teacher!: string

  @Column({
    default: 0,
  })
  students!: number

  @Column({
    default: 40,
  })
  capacity!: number

  @Column({
    nullable: true,
  })
  room!: string

  @Column('decimal', {
    precision: 3,
    scale: 1,
    default: 0,
  })
  gpa!: number

  @Column({
    default: 'Active',
  })
  status!: string

  @CreateDateColumn()
  created_at!: Date

}