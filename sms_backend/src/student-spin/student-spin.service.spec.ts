import { NotFoundException } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'

import { ClassEntity } from '../classes/entities/class.entity'
import { Student } from '../students/entities/student.entity'

import { StudentSpinService } from './student-spin.service'

const class7A = { id: 1, name: '7A', grade_level: '7' } as ClassEntity
const class7B = { id: 2, name: '7B', grade_level: '7' } as ClassEntity

const studentRows = [
  {
    id: 11,
    student_code: 'S001',
    first_name: 'Dara',
    last_name: 'Sok',
    class_id: 1,
  },
  {
    id: 12,
    student_code: 'S002',
    first_name: 'Rith',
    last_name: 'Chan',
    class_id: 1,
  },
  {
    id: 13,
    student_code: 'S003',
    first_name: 'Mali',
    last_name: 'Kheng',
    class_id: 1,
  },
] as Student[]

describe('StudentSpinService', () => {
  let service: StudentSpinService
  let studentRepository: { createQueryBuilder: jest.Mock }
  let classRepository: { find: jest.Mock; findOne: jest.Mock }
  let queryBuilder: {
    select: jest.Mock
    addSelect: jest.Mock
    where: jest.Mock
    andWhere: jest.Mock
    groupBy: jest.Mock
    orderBy: jest.Mock
    addOrderBy: jest.Mock
    getRawMany: jest.Mock
    getMany: jest.Mock
  }

  beforeEach(async () => {
    queryBuilder = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getRawMany: jest
        .fn()
        .mockResolvedValue([{ class_id: 1, student_count: '3' }]),
      getMany: jest.fn().mockImplementation(async () => [...studentRows]),
    }

    studentRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    }
    classRepository = {
      find: jest.fn().mockResolvedValue([class7A, class7B]),
      findOne: jest.fn().mockResolvedValue(class7A),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StudentSpinService,
        { provide: getRepositoryToken(Student), useValue: studentRepository },
        {
          provide: getRepositoryToken(ClassEntity),
          useValue: classRepository,
        },
      ],
    }).compile()

    service = module.get<StudentSpinService>(StudentSpinService)
  })

  it('lists classes with active student counts, including empty classes', async () => {
    await expect(service.listClasses()).resolves.toEqual([
      { id: 1, name: '7A', grade_level: '7', student_count: 3 },
      { id: 2, name: '7B', grade_level: '7', student_count: 0 },
    ])

    expect(queryBuilder.where).toHaveBeenCalledWith(
      'LOWER(student.status) = :status',
      { status: 'active' },
    )
  })

  it('lists only active students in the requested class with display names', async () => {
    const students = await service.listStudents({ class_id: 1 })

    expect(queryBuilder.where).toHaveBeenCalledWith(
      'student.class_id = :classId',
      { classId: 1 },
    )
    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      'LOWER(student.status) = :status',
      { status: 'active' },
    )
    expect(students).toHaveLength(3)
    expect(students[0]).toMatchObject({
      id: 11,
      first_name: 'Dara',
      last_name: 'Sok',
      full_name: 'Dara Sok',
      class_id: 1,
      class_name: '7A',
    })
  })

  it('rejects listing students for a class that does not exist', async () => {
    classRepository.findOne.mockResolvedValue(null)

    await expect(service.listStudents({ class_id: 99 })).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })

  it('picks a student from the requested class', async () => {
    const result = await service.pick({ class_id: 1 })

    expect(result.pool_size).toBe(3)
    expect(studentRows.map((student) => student.id)).toContain(
      result.student.id,
    )
    expect(result.student.full_name).toBeTruthy()
  })

  it('does not pick the same student twice in a row when alternatives exist', async () => {
    const result = await service.pick({ class_id: 1, exclude_id: 11 })

    expect(result.pool_size).toBe(2)
    expect(result.student.id).not.toBe(11)
  })

  it('still picks the only student when it was the previous result', async () => {
    queryBuilder.getMany.mockResolvedValue([studentRows[0]])

    const result = await service.pick({ class_id: 1, exclude_id: 11 })

    expect(result.student.id).toBe(11)
    expect(result.pool_size).toBe(1)
  })

  it('rejects a spin when the class has no active students', async () => {
    queryBuilder.getMany.mockResolvedValue([])

    await expect(service.pick({ class_id: 2 })).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })

  it('rejects a spin for a class that does not exist', async () => {
    classRepository.findOne.mockResolvedValue(null)

    await expect(service.pick({ class_id: 99 })).rejects.toBeInstanceOf(
      NotFoundException,
    )
  })
})
