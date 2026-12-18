import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { StudentsService } from './students.service';
import { Student } from './entities/student.entity';
import { Attendance } from '../attendance/entities/attendance.entity';
import { CreateStudentDto } from './dto/create-student.dto';
import { NotificationsService } from '../notifications/notifications.service';

const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

const studentPayload: CreateStudentDto = {
  student_code: 'SB20260001',
  first_name: 'Sokha',
  last_name: 'Chan',
  gender: 'Female',
  email: 'sokha@school.com',
  phone: '000000000',
  address: 'Phnom Penh',
  class_id: 1,
  status: 'Active',
};

describe('StudentsService', () => {
  let service: StudentsService;
  let studentRepository: {
    create: jest.Mock;
    save: jest.Mock;
    findOne: jest.Mock;
    delete: jest.Mock;
    remove: jest.Mock;
  };

  beforeEach(async () => {
    studentRepository = {
      create: jest.fn((data) => data),
      save: jest.fn(async (student) => ({ id: 1, ...student })),
      findOne: jest.fn().mockResolvedValue(null),
      delete: jest.fn(),
      remove: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StudentsService,
        { provide: getRepositoryToken(Student), useValue: studentRepository },
        {
          provide: getRepositoryToken(Attendance),
          useValue: { delete: jest.fn() },
        },
        {
          provide: NotificationsService,
          useValue: {
            notifyUsersByRole: jest.fn().mockResolvedValue(0),
            notifyStudent: jest.fn().mockResolvedValue(0),
            notifyUser: jest.fn().mockResolvedValue(0),
          },
        },
      ],
    }).compile();

    service = module.get<StudentsService>(StudentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('persists the uploaded photo when enrolling a student', async () => {
    await service.create({ ...studentPayload, photo_url: photo });

    expect(studentRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ photo_url: photo }),
    );
  });

  it('stores null when no photo is supplied', async () => {
    await service.create(studentPayload);

    expect(studentRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ photo_url: null }),
    );
  });

  it('clears an existing photo when the update sets it to null', async () => {
    const existing = { id: 1, ...studentPayload, photo_url: photo };
    studentRepository.findOne.mockResolvedValue(existing);

    await service.update(1, { photo_url: null });

    expect(existing.photo_url).toBeNull();
    expect(studentRepository.save).toHaveBeenCalledWith(existing);
  });
});
