import 'reflect-metadata'
import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

import { CreateTeacherDto } from './create.teacher.dto'

const baseTeacher = {
  first_name: 'Dara',
  last_name: 'Kim',
  gender: 'Female',
  email: 'dara@school.com',
  phone: '012345678',
  main_subject: 'English',
}

const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='

describe('CreateTeacherDto photo_url', () => {
  it('accepts a compressed raster image data URL', async () => {
    const dto = plainToInstance(CreateTeacherDto, { ...baseTeacher, photo_url: photo })
    expect(await validate(dto)).toEqual([])
  })

  it('allows adding a teacher without a photo', async () => {
    const dto = plainToInstance(CreateTeacherDto, baseTeacher)
    expect(await validate(dto)).toEqual([])
  })

  it('rejects SVG and non-image data URLs', async () => {
    for (const photo_url of [
      'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pg==',
      'https://example.com/photo.jpg',
      'javascript:alert(1)',
    ]) {
      const dto = plainToInstance(CreateTeacherDto, { ...baseTeacher, photo_url })
      const errors = await validate(dto)
      expect(errors.some((error) => error.property === 'photo_url')).toBe(true)
    }
  })

  it('rejects oversized photos', async () => {
    const dto = plainToInstance(CreateTeacherDto, {
      ...baseTeacher,
      photo_url: `data:image/jpeg;base64,${'A'.repeat(1_500_000)}`,
    })
    const errors = await validate(dto)
    expect(errors.some((error) => error.property === 'photo_url')).toBe(true)
  })
})
