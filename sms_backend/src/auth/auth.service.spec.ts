import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { MailService } from '../mail/mail.service';
import { PasswordResetToken } from './entities/password-reset-token.entity';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: { sign: jest.Mock };
  let usersService: {
    registerStudentAccount: jest.Mock;
    toSafeUser: jest.Mock;
  };

  beforeEach(async () => {
    jwtService = { sign: jest.fn().mockReturnValue('signed-token') };
    usersService = {
      registerStudentAccount: jest.fn(),
      toSafeUser: jest.fn((user) => user),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: jwtService },
        { provide: UsersService, useValue: usersService },
        { provide: MailService, useValue: { sendMail: jest.fn() } },
        { provide: ConfigService, useValue: { get: jest.fn() } },
        {
          provide: getRepositoryToken(PasswordResetToken),
          useValue: { update: jest.fn(), save: jest.fn(), findOne: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('registers a student and returns a login-shaped session', async () => {
    const dto = {
      student_code: 'STU1001',
      email: 'student@school.com',
      phone: '012 345 678',
      username: 'sokha',
      password: 'school123',
    };
    const safeUser = {
      id: 42,
      username: 'sokha',
      email: 'student@school.com',
      role_id: 5,
      student_id: 12,
      status: 'Active',
      full_name: 'Sokha Chan',
    };
    usersService.registerStudentAccount.mockResolvedValue(safeUser);
    usersService.toSafeUser.mockReturnValue(safeUser);

    const result = await service.registerStudent(dto);

    expect(usersService.registerStudentAccount).toHaveBeenCalledWith(dto);
    expect(usersService.toSafeUser).toHaveBeenCalledWith(safeUser);
    expect(jwtService.sign).toHaveBeenCalledWith({
      sub: 42,
      email: 'student@school.com',
      username: 'sokha',
      role_id: 5,
    });
    expect(result).toEqual({
      access_token: 'signed-token',
      token_type: 'Bearer',
      user: { ...safeUser, name: 'Sokha Chan' },
    });
  });
});
