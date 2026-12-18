import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

import { UpdateMaintenanceDto } from './update-maintenance.dto'

describe('UpdateMaintenanceDto', () => {
  it('accepts the payload sent by the Settings page', async () => {
    const dto = plainToInstance(UpdateMaintenanceDto, {
      enabled: true,
      message: 'We are upgrading the system.',
      until: '2026-11-24T10:00:00.000Z',
    })

    expect(await validate(dto)).toHaveLength(0)
  })

  it('accepts an empty message and a null finish time', async () => {
    const dto = plainToInstance(UpdateMaintenanceDto, {
      enabled: false,
      message: '',
      until: null,
    })

    expect(await validate(dto)).toHaveLength(0)
  })
})
