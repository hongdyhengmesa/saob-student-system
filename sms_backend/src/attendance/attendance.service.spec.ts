import { AttendanceQr } from './entities/attendance-qr.entity'
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AttendanceService } from './attendance.service';
import { Attendance } from './entities/attendance.entity';
import { Student } from '../students/entities/student.entity';
import { ClassEntity } from '../classes/entities/class.entity';
import { SchoolSetting } from '../settings/entities/school-setting.entity';
import { Subject } from '../subjects/entities/subject.entity';
import { TeacherSubject } from '../teacher-subjects/entities/teacher-subject.entity';

describe('AttendanceService', () => {
  let service: AttendanceService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttendanceService,
        { provide: getRepositoryToken(AttendanceQr), useValue: { upsert: jest.fn(), findOneBy: jest.fn() } },
        { provide: getRepositoryToken(Attendance), useValue: {} },
        { provide: getRepositoryToken(Student), useValue: {} },
        { provide: getRepositoryToken(ClassEntity), useValue: {} },
        { provide: getRepositoryToken(SchoolSetting), useValue: {} },
        { provide: getRepositoryToken(Subject), useValue: {} },
        { provide: getRepositoryToken(TeacherSubject), useValue: { findOne: jest.fn() } },
      ],
    }).compile();

    service = module.get<AttendanceService>(AttendanceService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
