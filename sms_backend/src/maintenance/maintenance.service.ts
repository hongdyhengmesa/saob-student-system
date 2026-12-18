import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'

import { MaintenanceSetting } from './entities/maintenance-setting.entity'
import { UpdateMaintenanceDto } from './dto/update-maintenance.dto'
import {
  getMaintenanceMessage,
  getMaintenanceRetrySeconds,
  getMaintenanceUntil,
  isMaintenanceEnabled,
} from '../common/maintenance'

export interface MaintenanceStatus {
  enabled: boolean
  message: string
  until: string | null
  retryAfterSeconds: number
  /** Which switch turned it on: the env flag or the database row. */
  source: 'env' | 'database' | null
  /** True when the env flag is forcing maintenance on regardless of the row. */
  envForced: boolean
}

const SINGLETON_ID = 1
const CACHE_MS = 5_000

@Injectable()
export class MaintenanceService {
  private cached?: { value: MaintenanceStatus; expiresAt: number }

  constructor(
    @InjectRepository(MaintenanceSetting)
    private readonly repository: Repository<MaintenanceSetting>,
  ) {}

  /**
   * Short-lived cache keeps the per-request middleware from hitting Postgres
   * on every API call. `update()` clears it so toggles take effect immediately.
   */
  async getStatus(): Promise<MaintenanceStatus> {
    if (this.cached && this.cached.expiresAt > Date.now()) {
      return this.cached.value
    }

    const value = await this.readStatus()
    this.cached = { value, expiresAt: Date.now() + CACHE_MS }
    return value
  }

  private async readStatus(): Promise<MaintenanceStatus> {
    const envEnabled = isMaintenanceEnabled()

    let row: MaintenanceSetting | null = null

    try {
      row = await this.repository.findOne({ where: { id: SINGLETON_ID } })
    } catch {
      // A fresh deployment may not have the table yet. Fall back to the env
      // configuration so a missing migration never takes the API down.
    }

    const dbEnabled = Boolean(row?.enabled)

    let until: string | null = getMaintenanceUntil()
    if (row?.until) {
      const parsed = new Date(row.until)
      if (!Number.isNaN(parsed.getTime())) {
        until = parsed.toISOString()
      }
    }

    return {
      enabled: envEnabled || dbEnabled,
      message: row?.message?.trim() || getMaintenanceMessage(),
      until,
      retryAfterSeconds: getMaintenanceRetrySeconds(),
      source: envEnabled ? 'env' : dbEnabled ? 'database' : null,
      envForced: envEnabled,
    }
  }

  async update(dto: UpdateMaintenanceDto): Promise<MaintenanceStatus> {
    let row = await this.repository.findOne({ where: { id: SINGLETON_ID } })

    if (!row) {
      row = this.repository.create({ id: SINGLETON_ID })
    }

    row.enabled = dto.enabled

    if (dto.message !== undefined) {
      row.message = dto.message.trim()
    }

    if (dto.until !== undefined) {
      const parsed = dto.until ? new Date(dto.until) : null
      row.until = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null
    }

    await this.repository.save(row)

    // Make the change visible to the middleware on the very next request.
    this.cached = undefined

    return this.getStatus()
  }
}
