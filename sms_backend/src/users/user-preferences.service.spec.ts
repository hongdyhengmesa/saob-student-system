import { Repository } from 'typeorm'

import { UserPreferences } from './entities/user-preferences.entity'
import {
  DEFAULT_PREFERENCES,
  UserPreferencesService,
} from './user-preferences.service'

describe('UserPreferencesService', () => {
  let service: UserPreferencesService
  let repository: { findOne: jest.Mock; create: jest.Mock; save: jest.Mock }

  beforeEach(() => {
    repository = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((values) => values),
      save: jest.fn().mockResolvedValue(undefined),
    }
    service = new UserPreferencesService(
      repository as unknown as Repository<UserPreferences>,
    )
  })

  it('returns defaults when a user has no saved preferences', async () => {
    await expect(service.get(7)).resolves.toEqual(DEFAULT_PREFERENCES)
  })

  it('merges a partial update with the defaults before persisting', async () => {
    await expect(
      service.update(7, { sidebar_collapsed: true, locale: 'km' }),
    ).resolves.toEqual({
      ...DEFAULT_PREFERENCES,
      sidebar_collapsed: true,
      locale: 'km',
    })

    expect(repository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 7,
        values: expect.objectContaining({ sidebar_collapsed: true, locale: 'km' }),
      }),
    )
  })

  it('updates the existing row instead of creating a duplicate', async () => {
    const row = {
      id: 1,
      user_id: 7,
      values: { ...DEFAULT_PREFERENCES, locale: 'en' },
    }
    repository.findOne.mockResolvedValueOnce(row)

    await service.update(7, { selected_course_id: 12 })

    expect(repository.create).not.toHaveBeenCalled()
    expect(row.values).toEqual(
      expect.objectContaining({ locale: 'en', selected_course_id: 12 }),
    )
  })
})
