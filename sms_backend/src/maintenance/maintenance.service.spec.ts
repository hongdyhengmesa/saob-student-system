import { Test } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'

import { MaintenanceService } from './maintenance.service'
import { MaintenanceSetting } from './entities/maintenance-setting.entity'

const originalEnv = { ...process.env }

describe('MaintenanceService', () => {
  let service: MaintenanceService

  let row: Partial<MaintenanceSetting> | null

  const repository = {
    findOne: jest.fn(async () => row),
    create: jest.fn((value) => ({ ...value })),
    save: jest.fn(async (value) => {
      row = { ...value }
      return row
    }),
  }

  beforeEach(async () => {
    process.env = { ...originalEnv }
    delete process.env.MAINTENANCE_MODE
    row = null
    jest.clearAllMocks()

    const module = await Test.createTestingModule({
      providers: [
        MaintenanceService,
        {
          provide: getRepositoryToken(MaintenanceSetting),
          useValue: repository,
        },
      ],
    }).compile()

    service = module.get(MaintenanceService)
  })

  afterAll(() => {
    process.env = { ...originalEnv }
  })

  it('is off when neither the env flag nor the database row is set', async () => {
    const status = await service.getStatus()

    expect(status.enabled).toBe(false)
    expect(status.source).toBeNull()
    expect(status.envForced).toBe(false)
  })

  it('uses the database message when the row enables maintenance', async () => {
    row = { id: 1, enabled: true, message: 'Back soon', until: null }

    const status = await service.getStatus()

    expect(status.enabled).toBe(true)
    expect(status.message).toBe('Back soon')
    expect(status.source).toBe('database')
    expect(status.envForced).toBe(false)
  })

  it('treats the env flag as a forced override', async () => {
    process.env.MAINTENANCE_MODE = 'true'

    const status = await service.getStatus()

    expect(status.enabled).toBe(true)
    expect(status.envForced).toBe(true)
    expect(status.source).toBe('env')
  })

  it('persists updates and invalidates the cached status', async () => {
    // Prime the cache with the "off" status.
    expect((await service.getStatus()).enabled).toBe(false)

    const updated = await service.update({
      enabled: true,
      message: '  Upgrading now  ',
    })

    expect(updated.enabled).toBe(true)
    expect(updated.message).toBe('Upgrading now')
    expect(repository.save).toHaveBeenCalledTimes(1)
    expect(await service.getStatus()).toEqual(updated)
  })
})
