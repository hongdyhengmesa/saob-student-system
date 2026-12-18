import { BadRequestException } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'

import { Subject } from '../subjects/entities/subject.entity'
import { TeacherSubject } from '../teacher-subjects/entities/teacher-subject.entity'

import { TeachersService } from './teachers.service'
import { Teacher } from './entities/teacher.entity'
import { CreateTeacherDto } from './dto/create.teacher.dto'

const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='

const teacherPayload: CreateTeacherDto = {
  first_name: 'Dara',
  last_name: 'Kim',
  gender: 'Female',
  email: 'dara@school.com',
  phone: '012345678',
}

const subjects = [
  { id: 1, name: 'English' },
  { id: 2, name: 'Physics' },
] as Subject[]

describe('TeachersService', () => {
  let service: TeachersService
  let teacherRepository: {
    create: jest.Mock
    save: jest.Mock
    findOne: jest.Mock
    remove: jest.Mock
    createQueryBuilder: jest.Mock
  }
  let teacherSubjectRepository: {
    find: jest.Mock
    delete: jest.Mock
    create: jest.Mock
    save: jest.Mock
  }
  let subjectRepository: { find: jest.Mock }
  let links: Array<{ id: number; teacher: { id: number }; subject: Subject }>

  beforeEach(async () => {
    links = []

    teacherRepository = {
      create: jest.fn((data) => data),
      save: jest.fn(async (teacher) => ({ id: 1, ...teacher })),
      findOne: jest.fn().mockResolvedValue(null),
      remove: jest.fn(),
      createQueryBuilder: jest.fn(),
    }
    teacherSubjectRepository = {
      find: jest.fn(async () => [...links]),
      delete: jest.fn(async () => {
        links = []
      }),
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (rows) => {
        links = rows.map((row: Record<string, unknown>, index: number) => ({
          id: index + 1,
          ...row,
        })) as typeof links
        return links
      }),
    }
    subjectRepository = {
      find: jest.fn(async ({ where }: { where: { id?: unknown; name?: unknown } }) => {
        if (where.name) {
          const operator = where.name as { value?: string }
          const term = String(operator?.value ?? '').replace(/%/g, '').toLowerCase()
          return subjects.filter((subject) => subject.name.toLowerCase().includes(term))
        }

        const operator = where.id as { value?: number[]; values?: number[] } | undefined
        const ids = operator?.value ?? operator?.values ?? []
        return subjects.filter((subject) => ids.includes(Number(subject.id)))
      }),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeachersService,
        { provide: getRepositoryToken(Teacher), useValue: teacherRepository },
        {
          provide: getRepositoryToken(TeacherSubject),
          useValue: teacherSubjectRepository,
        },
        { provide: getRepositoryToken(Subject), useValue: subjectRepository },
      ],
    }).compile()

    service = module.get<TeachersService>(TeachersService)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })

  it('persists the uploaded photo when adding a teacher', async () => {
    await service.create({ ...teacherPayload, photo_url: photo })

    expect(teacherRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ photo_url: photo }),
    )
  })

  it('stores null when no photo is supplied', async () => {
    await service.create(teacherPayload)

    expect(teacherRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ photo_url: null }),
    )
  })

  it('clears an existing photo when the update sets it to null', async () => {
    const existing = { id: 1, ...teacherPayload, photo_url: photo }
    teacherRepository.findOne.mockResolvedValue(existing)

    await service.update(1, { photo_url: null })

    expect(teacherRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ photo_url: null }),
    )
  })

  it('saves every selected subject and exposes the full set', async () => {
    const result = await service.create({
      ...teacherPayload,
      subject_ids: [2, 1],
    })

    expect(teacherSubjectRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ subject: expect.objectContaining({ id: 2 }) }),
        expect.objectContaining({ subject: expect.objectContaining({ id: 1 }) }),
      ]),
    )
    expect(result.subject_ids).toEqual([2, 1])
    expect(result.subjects.map((subject) => subject.name)).toEqual([
      'Physics',
      'English',
    ])
    expect(result.main_subject).toBe('Physics')
  })

  it('ignores subjects for leadership positions', async () => {
    const result = await service.create({
      ...teacherPayload,
      position: 'head_school',
      subject_ids: [1, 2],
    })

    expect(subjectRepository.find).not.toHaveBeenCalled()
    expect(teacherSubjectRepository.save).not.toHaveBeenCalled()
    expect(result.subject_ids).toEqual([])
    expect(result.main_subject).toBeNull()
  })

  it('clears subjects when a teacher moves to a leadership position', async () => {
    links = [
      { id: 1, teacher: { id: 1 }, subject: subjects[0] },
    ]
    teacherRepository.findOne.mockResolvedValue({ id: 1, ...teacherPayload })
    subjectRepository.find.mockResolvedValue([])

    const result = await service.update(1, { position: 'assistant_school' })

    expect(teacherSubjectRepository.delete).toHaveBeenCalledWith({
      teacher: { id: 1 },
    })
    expect(result.subject_ids).toEqual([])
  })

  it('rejects subject ids that do not exist', async () => {
    subjectRepository.find.mockResolvedValue([subjects[0]])

    await expect(
      service.create({ ...teacherPayload, subject_ids: [1, 99] }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('attaches subjects to every teacher in a list', async () => {
    links = [{ id: 1, teacher: { id: 1 }, subject: subjects[0] }]
    const queryBuilder = {
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([{ id: 1, ...teacherPayload }]),
    }
    teacherRepository.createQueryBuilder.mockReturnValue(queryBuilder)

    const result = (await service.findAll()) as Array<{
      subject_ids: number[]
    }>

    expect(result[0].subject_ids).toEqual([1])
    expect(teacherSubjectRepository.find).toHaveBeenCalledWith(
      expect.objectContaining({
        relations: { teacher: true, subject: true },
      }),
    )
  })

  it('filters by any assigned subject and loads the teacher relation', async () => {
    links = [{ id: 1, teacher: { id: 1 }, subject: subjects[1] }]
    const queryBuilder = {
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([{ id: 1, ...teacherPayload }]),
    }
    teacherRepository.createQueryBuilder.mockReturnValue(queryBuilder)

    const result = (await service.findAll({ main_subject: 'phys' })) as Array<{
      id: number
      subject_ids: number[]
    }>

    expect(result).toHaveLength(1)
    expect(result[0].id).toBe(1)
    expect(result[0].subject_ids).toEqual([2])
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'teacher.id IN (:...teacherIds)',
      { teacherIds: [1] },
    )
    expect(teacherSubjectRepository.find).toHaveBeenCalledWith(
      expect.objectContaining({ relations: { teacher: true } }),
    )
  })
})
