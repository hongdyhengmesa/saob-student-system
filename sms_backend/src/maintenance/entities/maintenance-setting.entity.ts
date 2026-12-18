import {
  Column,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm'

/**
 * Single row (id = 1) holding the runtime maintenance switch.
 *
 * Keeping this in the database lets an admin turn maintenance on/off without
 * restarting the backend. The `MAINTENANCE_MODE` environment variable remains
 * an emergency override that always wins.
 */
@Entity('maintenance_settings')
export class MaintenanceSetting {
  @PrimaryColumn()
  id!: number

  @Column({ default: false })
  enabled!: boolean

  @Column({ type: 'varchar', length: 1000, default: '' })
  message!: string

  @Column({ type: 'timestamptz', nullable: true })
  until!: Date | null

  @UpdateDateColumn()
  updated_at!: Date
}
