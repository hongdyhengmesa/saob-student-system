import 'reflect-metadata'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

import { CreateStudentDto } from './create-student.dto'

const baseStudent = {
  student_code: 'SB20260001',
  first_name: 'Sokha',
  last_name: 'Chan',
  gender: 'Female',
  email: 'sokha@school.com',
  phone: '000000000',
  address: 'Phnom Penh',
  class_id: 1,
  status: 'Active',
}

const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='

describe('CreateStudentDto photo_url', () => {
  it('accepts a compressed raster image data URL', async () => {
    const dto = plainToInstance(CreateStudentDto, { ...baseStudent, photo_url: photo })
    expect(await validate(dto)).toEqual([])
  })

  it('allows enrollment without a photo', async () => {
    const dto = plainToInstance(CreateStudentDto, baseStudent)
    expect(await validate(dto)).toEqual([])
  })

  it('rejects SVG and non-image data URLs', async () => {
    for (const photo_url of [
      'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pg==',
      'https://example.com/photo.jpg',
      'javascript:alert(1)',
    ]) {
      const dto = plainToInstance(CreateStudentDto, { ...baseStudent, photo_url })
      const errors = await validate(dto)
      expect(errors.some((error) => error.property === 'photo_url')).toBe(true)
    }
  })

  it('rejects oversized photos', async () => {
    const dto = plainToInstance(CreateStudentDto, {
      ...baseStudent,
      photo_url: `data:image/jpeg;base64,${'A'.repeat(1_500_000)}`,
    })
    const errors = await validate(dto)
    expect(errors.some((error) => error.property === 'photo_url')).toBe(true)
  })
})
