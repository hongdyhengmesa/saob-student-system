import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { StudentRegisterDto } from './student-register.dto';

describe('StudentRegisterDto', () => {
  const validPayload = {
    student_code: 'STU1001',
    email: 'student@school.com',
    phone: '012 345 678',
    username: 'sokha',
    password: 'school123',
  };

  it('accepts a valid registration payload', async () => {
    const dto = plainToInstance(StudentRegisterDto, validPayload);

    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejects a password shorter than 8 characters', async () => {
    const dto = plainToInstance(StudentRegisterDto, {
      ...validPayload,
      password: 'short',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'password')).toBe(true);
  });

  it('rejects an invalid email', async () => {
    const dto = plainToInstance(StudentRegisterDto, {
      ...validPayload,
      email: 'not-an-email',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'email')).toBe(true);
  });
});
