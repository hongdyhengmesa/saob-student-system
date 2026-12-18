import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
} from 'typeorm'

/**
 * An uploaded lesson video. The bytes live in PostgreSQL so lesson media is
 * part of the same durable store as the rest of the application data.
 */
@Entity('lesson_media')
export class LessonMedia {
  /** Random UUID plus extension; used as the public, unguessable URL segment. */
  @PrimaryColumn({ type: 'varchar', length: 45 })
  filename!: string

  @Column({ type: 'varchar', length: 40 })
  content_type!: string

  @Column({ type: 'int' })
  size_bytes!: number

  @Column({ type: 'bytea' })
  data!: Buffer

  @CreateDateColumn()
  created_at!: Date
}
