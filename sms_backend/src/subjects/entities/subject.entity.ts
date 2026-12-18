import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm'

@Entity('subjects')
export class Subject {

  @PrimaryGeneratedColumn()
  id!: number

  @Column()
  name!: string

  @Column({ type: 'varchar', nullable: true })
  name_kh!: string | null

  @Column({
    unique: true,
  })
  code!: string

  @Column()
  category!: string

  @Column()
  grade_level!: string

  @Column({
    nullable: true,
  })
  teacher!: string

  @Column({
    default: 0,
  })
  enrolled!: number

  @Column({
    default: 0,
  })
  avg!: number

  @Column({
    default: '📘',
  })
  emoji!: string

  @Column({ type: 'text', nullable: true })
  description!: string | null

  @Column({ type: 'float', nullable: true })
  credit_hours!: number | null

  @CreateDateColumn()
  created_at!: Date

}