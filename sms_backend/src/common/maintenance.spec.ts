import {
  getMaintenanceMessage,
  getMaintenanceRetrySeconds,
  getMaintenanceUntil,
  isMaintenanceEnabled,
} from './maintenance'

const originalEnv = { ...process.env }

afterEach(() => {
  process.env = { ...originalEnv }
})

describe('maintenance configuration', () => {
  it('is off unless explicitly enabled', () => {
    delete process.env.MAINTENANCE_MODE
    expect(isMaintenanceEnabled()).toBe(false)

    process.env.MAINTENANCE_MODE = 'TRUE'
    expect(isMaintenanceEnabled()).toBe(true)
  })

  it('uses the configured message and until value', () => {
    process.env.MAINTENANCE_MESSAGE = '  Upgrading now  '
    process.env.MAINTENANCE_UNTIL = '2026-11-24T10:00:00Z'

    expect(getMaintenanceMessage()).toBe('Upgrading now')
    expect(getMaintenanceUntil()).toBe('2026-11-24T10:00:00Z')
  })

  it('falls back to a safe retry interval', () => {
    delete process.env.MAINTENANCE_RETRY_SECONDS
    expect(getMaintenanceRetrySeconds()).toBe(300)

    process.env.MAINTENANCE_RETRY_SECONDS = '45'
    expect(getMaintenanceRetrySeconds()).toBe(45)
  })
})
