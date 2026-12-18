import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { UsersService } from './users.service';
import { RoleId, UserEntity } from './entities/user.entity';
import { Student } from '../students/entities/student.entity';
import { Teacher } from '../teachers/entities/teacher.entity';

describe('UsersService', () => {
  let service: UsersService;
  let userRepository: {
    findOne: jest.Mock;
    find: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let studentRepository: { createQueryBuilder: jest.Mock; find: jest.Mock };
  let teacherRepository: { findOne: jest.Mock; find: jest.Mock };
  let queryBuilder: { where: jest.Mock; getMany: jest.Mock };
  let create: jest.SpyInstance;

  const dto = {
    student_code: ' stu1001 ',
    email: ' Student@School.com ',
    phone: '+012 345 678',
    username: ' sokha ',
    password: 'school123',
  };

  const student = {
    id: 12,
    student_code: 'STU1001',
    first_name: 'Sokha',
    last_name: 'Chan',
    email: 'Student@School.com',
    phone: '012-345-678',
    status: 'active',
  } as unknown as Student;

  beforeEach(async () => {
    queryBuilder = {
      where: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([student]),
    };
    userRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn((data) => data),
      save: jest.fn(async (user) => user),
    };
    studentRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
      find: jest.fn().mockResolvedValue([]),
    };
    teacherRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      find: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(UserEntity), useValue: userRepository },
        {
          provide: getRepositoryToken(Student),
          useValue: studentRepository,
        },
        {
          provide: getRepositoryToken(Teacher),
          useValue: teacherRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    create = jest.spyOn(service, 'create').mockResolvedValue({} as never);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('rejects details that do not match one active student', async () => {
    queryBuilder.getMany.mockResolvedValue([]);

    await expect(service.registerStudentAccount(dto)).rejects.toThrow(
      BadRequestException,
    );
    expect(userRepository.findOne).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a student with different contact details', async () => {
    queryBuilder.getMany.mockResolvedValue([
      { ...student, email: 'other@school.com' },
    ]);

    await expect(service.registerStudentAccount(dto)).rejects.toThrow(
      BadRequestException,
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects an inactive student record', async () => {
    queryBuilder.getMany.mockResolvedValue([
      { ...student, status: 'Inactive' },
    ]);

    await expect(service.registerStudentAccount(dto)).rejects.toThrow(
      BadRequestException,
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a student record that already has an account', async () => {
    userRepository.findOne.mockResolvedValue({ id: 99, student_id: 12 });

    await expect(service.registerStudentAccount(dto)).rejects.toThrow(
      ConflictException,
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('creates a student account from normalized details', async () => {
    const created = { id: 42 } as never;
    create.mockResolvedValue(created);

    const result = await service.registerStudentAccount(dto);

    expect(queryBuilder.where).toHaveBeenCalledWith(
      'LOWER(student.student_code) = LOWER(:student_code)',
      { student_code: 'stu1001' },
    );
    expect(userRepository.findOne).toHaveBeenCalledWith({
      where: { student_id: 12 },
    });
    expect(create).toHaveBeenCalledWith({
      username: 'sokha',
      email: 'student@school.com',
      password: 'school123',
      full_name: 'Sokha Chan',
      role_id: RoleId.STUDENT,
      status: 'Active',
      student_id: 12,
    });
    expect(result).toBe(created);
  });

  it('generates new passwords for linked student accounts on export', async () => {
    const account = {
      id: 77,
      student_id: 12,
      username: 'sokha',
      email: 'student@school.com',
      role_id: RoleId.STUDENT,
      status: 'Active',
      password: '',
    } as UserEntity;

    studentRepository.find.mockResolvedValue([
      {
        ...student,
        first_name: 'Sokha',
        last_name: 'Chan',
        class_id: 3,
      },
    ]);
    userRepository.find.mockResolvedValue([account]);

    const result = await service.exportStudentCredentials();

    expect(result.total_students).toBe(1);
    expect(result.missing_accounts).toEqual([]);
    expect(result.accounts).toHaveLength(1);
    expect(result.accounts[0].username).toBe('sokha');
    expect(result.accounts[0].password).toHaveLength(10);
    expect(account.password).not.toBe(result.accounts[0].password);

    const matches = await bcrypt.compare(
      result.accounts[0].password,
      account.password,
    );
    expect(matches).toBe(true);
    expect(userRepository.save).toHaveBeenCalledWith([account]);
  });

  it('lists students without an account instead of creating one', async () => {
    studentRepository.find.mockResolvedValue([
      { ...student, first_name: 'Sokha', last_name: 'Chan', class_id: 3 },
    ]);

    const result = await service.exportStudentCredentials();

    expect(result.accounts).toEqual([]);
    expect(result.missing_accounts).toHaveLength(1);
    expect(result.missing_accounts[0].student_code).toBe('STU1001');
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('generates new passwords for linked teacher accounts on export', async () => {
    const account = {
      id: 78,
      teacher_id: 3,
      username: 'dara',
      email: 'dara@school.com',
      role_id: RoleId.TEACHER,
      status: 'Active',
      password: '',
    } as UserEntity;

    teacherRepository.find.mockResolvedValue([
      {
        id: 3,
        first_name: 'Dara',
        last_name: 'Kim',
        email: 'dara@school.com',
        position: 'teacher',
      },
    ]);
    userRepository.find.mockResolvedValue([account]);

    const result = await service.exportTeacherCredentials();

    expect(result.total_teachers).toBe(1);
    expect(result.missing_accounts).toEqual([]);
    expect(result.accounts).toHaveLength(1);
    expect(result.accounts[0].username).toBe('dara');
    expect(result.accounts[0].password).toHaveLength(10);
    expect(account.password).not.toBe(result.accounts[0].password);

    const matches = await bcrypt.compare(
      result.accounts[0].password,
      account.password,
    );
    expect(matches).toBe(true);
    expect(userRepository.save).toHaveBeenCalledWith([account]);
  });

  it('lists teacher profiles without an account on export', async () => {
    teacherRepository.find.mockResolvedValue([
      {
        id: 3,
        first_name: 'Dara',
        last_name: 'Kim',
        email: 'dara@school.com',
        position: 'teacher',
      },
    ]);
    userRepository.find.mockResolvedValue([]);

    const result = await service.exportTeacherCredentials();

    expect(result.accounts).toEqual([]);
    expect(result.missing_accounts).toHaveLength(1);
    expect(result.missing_accounts[0].teacher_id).toBe(3);
    expect(userRepository.save).not.toHaveBeenCalled();
  });

  it('creates a teacher account linked to the selected teacher', async () => {
    create.mockRestore();
    teacherRepository.findOne.mockResolvedValue({
      id: 3,
      first_name: 'Dara',
      last_name: 'Kim',
      email: 'dara@school.com',
    });

    const result = await service.create({
      username: 'dara',
      email: 'dara@school.com',
      password: 'password123',
      role_id: RoleId.TEACHER,
      teacher_id: 3,
    });

    expect(teacherRepository.findOne).toHaveBeenCalledWith({ where: { id: 3 } });
    expect(userRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        teacher_id: 3,
        full_name: 'Dara Kim',
        role_id: RoleId.TEACHER,
      }),
    );
    expect(result.teacher_id).toBe(3);
  });

  it('requires a teacher selection for teacher accounts', async () => {
    create.mockRestore();

    await expect(
      service.create({
        username: 'dara',
        email: 'dara@school.com',
        password: 'password123',
        role_id: RoleId.TEACHER,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects a teacher that already has an account', async () => {
    create.mockRestore();
    teacherRepository.findOne.mockResolvedValue({ id: 3, first_name: 'Dara' });
    userRepository.findOne.mockResolvedValue({ id: 99, teacher_id: 3 });

    await expect(
      service.create({
        username: 'dara2',
        email: 'dara2@school.com',
        password: 'password123',
        role_id: RoleId.TEACHER,
        teacher_id: 3,
      }),
    ).rejects.toThrow(ConflictException);
  });
});
