import 'reflect-metadata'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

import { MarkAttendanceDto } from './mark-attendance.dto'

const base = { status: 'present' }

describe('MarkAttendanceDto checkInTime', () => {
  it.each(['09:30', '09:30:15', '3:45 PM', '11:05:30 am'])(
    'accepts %s',
    async (checkInTime) => {
      const dto = plainToInstance(MarkAttendanceDto, { ...base, checkInTime })
      expect(await validate(dto)).toEqual([])
    },
  )

  it.each(['25:00', '09:60', '3:45 PM later', 'not-a-time', '7:5 PM'])(
    'rejects %s',
    async (checkInTime) => {
      const dto = plainToInstance(MarkAttendanceDto, { ...base, checkInTime })
      const errors = await validate(dto)
      expect(errors.some((error) => error.property === 'checkInTime')).toBe(true)
    },
  )

  it('allows a blank time so the server can capture it', async () => {
    const dto = plainToInstance(MarkAttendanceDto, { ...base, checkInTime: '' })
    expect(await validate(dto)).toEqual([])
  })
})
