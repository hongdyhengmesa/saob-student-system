import { BadRequestException, ConflictException } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'

import { ScheduleService } from './schedule.service'
import { Schedule } from './entities/schedule.entity'
import { ClassEntity } from '../classes/entities/class.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { Teacher } from '../teachers/entities/teacher.entity'
import { SchoolSetting } from '../settings/entities/school-setting.entity'

const classroom = {
  id: 1,
  name: 'Grade 7A',
  grade_level: '7',
} as ClassEntity

const subject = {
  id: 1,
  name: 'Khmer',
  code: 'KHM',
  grade_level: '7A',
} as Subject

const entry = {
  id: 1,
  classId: 1,
  subjectId: 1,
  teacherId: null,
  weekday: 1,
  periodId: 3,
  class: classroom,
  subject,
  teacher: null,
  created_at: new Date('2026-11-23T00:00:00Z'),
} as Schedule

describe('ScheduleService', () => {
  let service: ScheduleService
  let scheduleRepository: {
    findOne: jest.Mock
    findOneOrFail: jest.Mock
    find: jest.Mock
    create: jest.Mock
    save: jest.Mock
    delete: jest.Mock
  }

  beforeEach(async () => {
    scheduleRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      findOneOrFail: jest.fn().mockResolvedValue(entry),
      find: jest.fn().mockResolvedValue([entry]),
      create: jest.fn((data) => data as Schedule),
      save: jest.fn().mockResolvedValue(entry),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScheduleService,
        {
          provide: getRepositoryToken(Schedule),
          useValue: scheduleRepository,
        },
        {
          provide: getRepositoryToken(ClassEntity),
          useValue: { findOne: jest.fn().mockResolvedValue(classroom) },
        },
        {
          provide: getRepositoryToken(Subject),
          useValue: { findOne: jest.fn().mockResolvedValue(subject) },
        },
        {
          provide: getRepositoryToken(Teacher),
          useValue: { findOne: jest.fn().mockResolvedValue(null) },
        },
        {
          provide: getRepositoryToken(SchoolSetting),
          useValue: {
            findOne: jest.fn().mockResolvedValue({
              id: 1,
              timezone: 'Asia/Phnom_Penh',
            }),
          },
        },
      ],
    }).compile()

    service = module.get<ScheduleService>(ScheduleService)
  })

  it('creates a timetable entry with readable class and subject names', async () => {
    const result = await service.create({
      classId: 1,
      subjectId: 1,
      weekday: 1,
      periodId: 3,
    })

    expect(result.className).toBe('Grade 7A')
    expect(result.subjectName).toBe('Khmer')
    expect(result.periodLabel).toBe('9:00 – 10:00')
    expect(result.dayLabel).toBe('Monday')
  })

  it('rejects a subject from another grade', async () => {
    const module = await Test.createTestingModule({
      providers: [
        ScheduleService,
        {
          provide: getRepositoryToken(Schedule),
          useValue: scheduleRepository,
        },
        {
          provide: getRepositoryToken(ClassEntity),
          useValue: { findOne: jest.fn().mockResolvedValue(classroom) },
        },
        {
          provide: getRepositoryToken(Subject),
          useValue: {
            findOne: jest.fn().mockResolvedValue({
              ...subject,
              grade_level: '9A',
            }),
          },
        },
        {
          provide: getRepositoryToken(Teacher),
          useValue: { findOne: jest.fn() },
        },
        {
          provide: getRepositoryToken(SchoolSetting),
          useValue: { findOne: jest.fn() },
        },
      ],
    }).compile()

    await expect(
      module.get<ScheduleService>(ScheduleService).create({
        classId: 1,
        subjectId: 1,
        weekday: 1,
        periodId: 3,
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('rejects two subjects in the same class and slot', async () => {
    scheduleRepository.findOne.mockResolvedValue(entry)

    await expect(
      service.create({
        classId: 1,
        subjectId: 1,
        weekday: 1,
        periodId: 3,
      }),
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('returns the current and next slot for attendance', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-11-23T02:00:00Z'))
    scheduleRepository.find.mockResolvedValue([entry])

    try {
      const result = await service.getNow()

      expect(result.timezone).toBe('Asia/Phnom_Penh')
      expect(result.date).toBe('2026-11-23')
      expect(result.current?.periodId).toBe(3)
      expect(result.current?.entries).toHaveLength(1)
      expect(result.next?.periodId).toBe(4)
    } finally {
      jest.useRealTimers()
    }
  })
})
