import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'

import { CreateUserDto } from './create-user.dto'

describe('CreateUserDto', () => {
  const base = {
    username: 'headteacher',
    email: 'head@school.com',
    password: 'password123',
  }

  it('accepts the head teacher role id', async () => {
    const dto = plainToInstance(CreateUserDto, { ...base, role_id: 4 })

    expect(await validate(dto)).toHaveLength(0)
  })

  it('accepts the student role id', async () => {
    const dto = plainToInstance(CreateUserDto, { ...base, role_id: 5 })

    expect(await validate(dto)).toHaveLength(0)
  })

  it('rejects unknown role ids', async () => {
    const dto = plainToInstance(CreateUserDto, { ...base, role_id: 6 })
    const errors = await validate(dto)

    expect(errors.some((error) => error.property === 'role_id')).toBe(true)
  })

  it('accepts a student_id link', async () => {
    const dto = plainToInstance(CreateUserDto, {
      ...base,
      role_id: 5,
      student_id: 12,
    })

    expect(await validate(dto)).toHaveLength(0)
  })

  it('accepts null to clear a student_id link', async () => {
    const dto = plainToInstance(CreateUserDto, {
      ...base,
      role_id: 5,
      student_id: null,
    })

    expect(await validate(dto)).toHaveLength(0)
  })

  it('accepts a teacher_id link', async () => {
    const dto = plainToInstance(CreateUserDto, {
      ...base,
      role_id: 2,
      teacher_id: 3,
    })

    expect(await validate(dto)).toHaveLength(0)
  })

  it('accepts null to clear a teacher_id link', async () => {
    const dto = plainToInstance(CreateUserDto, {
      ...base,
      role_id: 2,
      teacher_id: null,
    })

    expect(await validate(dto)).toHaveLength(0)
  })

  it('rejects a non-positive teacher_id', async () => {
    const dto = plainToInstance(CreateUserDto, {
      ...base,
      role_id: 2,
      teacher_id: 0,
    })

    const errors = await validate(dto)

    expect(errors.some((error) => error.property === 'teacher_id')).toBe(true)
  })
})
