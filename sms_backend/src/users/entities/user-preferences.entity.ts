import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

import { UserEntity } from './user.entity'

/**
 * Per-user UI preferences. Stored in the database so they survive browser
 * changes and are never written to localStorage.
 */
@Entity('user_preferences')
export class UserPreferences {
  @PrimaryGeneratedColumn()
  id!: number

  @Column({ type: 'int', unique: true })
  user_id!: number

  @OneToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: UserEntity

  @Column({ type: 'jsonb', default: {} })
  values!: Record<string, unknown>

  @CreateDateColumn()
  created_at!: Date

  @UpdateDateColumn()
  updated_at!: Date
}
