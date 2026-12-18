import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'
import { ScoresService } from './scores.service'
import { Score } from './entities/score.entity'
import { Student } from '../students/entities/student.entity'
import { ClassEntity } from '../classes/entities/class.entity'
import { NotificationsService } from '../notifications/notifications.service'

describe('ScoresService', () => {
  let service: ScoresService

  const scoreRepository = {
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    merge: jest.fn(),
    remove: jest.fn(),
  }

  const studentRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
  }

  const classRepository = {
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
  }

  beforeEach(async () => {
    jest.clearAllMocks()

    scoreRepository.find.mockResolvedValue([])
    classRepository.find.mockResolvedValue([])

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScoresService,
        { provide: getRepositoryToken(Score), useValue: scoreRepository },
        { provide: getRepositoryToken(Student), useValue: studentRepository },
        {
          provide: getRepositoryToken(ClassEntity),
          useValue: classRepository,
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
    }).compile()

    service = module.get<ScoresService>(ScoresService)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })

  describe('getRoster', () => {
    it('covers all classes when no class name is given', async () => {
      classRepository.find.mockResolvedValue([{ id: 1, name: '7A' }])

      studentRepository.find.mockResolvedValue([
        {
          id: 11,
          student_code: 'STU002',
          first_name: 'Tak',
          last_name: 'Chanthy',
          gender: 'Male',
          class_id: 1,
        },
      ])

      const roster = await service.getRoster({ month: 5, year: 2026 })

      expect(roster).toHaveLength(1)
      expect(roster[0]).toMatchObject({
        student_id: 11,
        class_name: '7A',
        has_score: false,
      })
    })

    it('returns an empty roster when the class does not exist', async () => {
      classRepository.findOne.mockResolvedValue(null)

      await expect(
        service.getRoster({ class_name: '7A', month: 5, year: 2026 }),
      ).resolves.toEqual([])
    })

    it('lists enrolled students and matches legacy name-only scores', async () => {
      classRepository.findOne.mockResolvedValue({ id: 1, name: '7A' })

      studentRepository.find.mockResolvedValue([
        {
          id: 10,
          student_code: 'STU001',
          first_name: 'John',
          last_name: 'Doe',
          gender: 'Male',
          class_id: 1,
        },
        {
          id: 11,
          student_code: 'STU002',
          first_name: 'Jane',
          last_name: 'Roe',
          gender: 'Female',
          class_id: 1,
        },
      ])

      scoreRepository.find.mockResolvedValue([
        {
          id: 5,
          student_id: null,
          student_name: 'jane   roe',
          class_name: '7A',
          month: 5,
          year: 2026,
          math: 80,
          total: 300,
          average: 60,
          grade: 'D',
          rank: '1',
        },
      ])

      const roster = await service.getRoster({
        class_name: '7A',
        month: 5,
        year: 2026,
      })

      expect(roster).toHaveLength(2)
      expect(roster[0]).toMatchObject({
        student_id: 10,
        student_name: 'John Doe',
        has_score: false,
        score_id: null,
        math: null,
      })
      expect(roster[1]).toMatchObject({
        student_id: 11,
        student_name: 'Jane Roe',
        has_score: true,
        score_id: 5,
        math: 80,
      })
    })
  })
})
