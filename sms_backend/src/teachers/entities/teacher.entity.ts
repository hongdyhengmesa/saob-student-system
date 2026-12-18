import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm'

@Entity('teachers')
export class Teacher {

  @PrimaryGeneratedColumn()
  id!: number

  @Column()
  first_name!: string

  @Column()
  last_name!: string

  @Column()
  gender!: string

  @Column({
    unique: true,
  })
  email!: string

  @Column()
  phone!: string

  // Leadership positions do not teach subjects. Defaults to teacher so older
  // rows keep their previous meaning.
  @Column({ default: 'teacher' })
  position!: string

  // Primary subject kept for existing filters/exports; the full set lives in
  // teacher_subjects and is exposed as `subjects` on the API view.
  @Column({ type: 'varchar', nullable: true })
  main_subject!: string | null

  // Compressed JPEG/PNG/WebP data URL from the teacher form.
  @Column('text', { nullable: true, default: null })
  photo_url!: string | null

  @CreateDateColumn()
  created_at!: Date

}