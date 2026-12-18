import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'

import { UpdatePreferencesDto } from './dto/update-preferences.dto'
import { UserPreferences } from './entities/user-preferences.entity'

export interface StoredPreferences {
  /** `null` means "follow the browser language". */
  locale: string | null
  sidebar_collapsed: boolean
  selected_course_id: number | null
  /** Notification keys such as `announcement:12` or `student-5`. */
  read_notification_keys: string[]
  remembered_email: string | null
}

export const DEFAULT_PREFERENCES: StoredPreferences = {
  locale: null,
  sidebar_collapsed: false,
  selected_course_id: null,
  read_notification_keys: [],
  remembered_email: null,
}

@Injectable()
export class UserPreferencesService {
  constructor(
    @InjectRepository(UserPreferences)
    private readonly preferencesRepository: Repository<UserPreferences>,
  ) {}

  async get(userId: number): Promise<StoredPreferences> {
    const row = await this.preferencesRepository.findOne({
      where: { user_id: userId },
    })

    return { ...DEFAULT_PREFERENCES, ...(row?.values ?? {}) }
  }

  async update(
    userId: number,
    dto: UpdatePreferencesDto,
  ): Promise<StoredPreferences> {
    const row = await this.preferencesRepository.findOne({
      where: { user_id: userId },
    })
    const current = { ...DEFAULT_PREFERENCES, ...(row?.values ?? {}) }
    const patch = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    )
    const next = { ...current, ...patch }

    if (row) {
      row.values = next
      await this.preferencesRepository.save(row)
    } else {
      await this.preferencesRepository.save(
        this.preferencesRepository.create({ user_id: userId, values: next }),
      )
    }

    return next
  }
}
