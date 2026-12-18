import { BadRequestException, ForbiddenException } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'

import { ClassEntity } from '../classes/entities/class.entity'
import { Student } from '../students/entities/student.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { UserEntity } from '../users/entities/user.entity'

import { ElearningService } from './elearning.service'
import { Course } from './entities/course.entity'
import { Enrollment } from './entities/enrollment.entity'
import { Lesson } from './entities/lesson.entity'
import { LessonProgress } from './entities/lesson-progress.entity'

const manager = { role_id: 1 } as UserEntity
const linkedStudent = { role_id: 5, student_id: 12 } as UserEntity
const unlinkedStudent = { role_id: 5, student_id: null } as UserEntity

const course = { id: 7, title: 'Algebra', subject_id: 3 } as Course

const lesson = {
  id: 21,
  course_id: 7,
  title: 'Linear equations',
  type: 'video',
  content_url: null,
  body: null,
  is_published: true,
} as Lesson

const enrollment = { id: 1, course_id: 7, student_id: 12 } as Enrollment

describe('ElearningService', () => {
  let service: ElearningService
  let queryBuilder: {
    andWhere: jest.Mock
    orderBy: jest.Mock
    getMany: jest.Mock
  }
  let courseRepository: {
    create: jest.Mock
    save: jest.Mock
    findOne: jest.Mock
    find: jest.Mock
    createQueryBuilder: jest.Mock
    delete: jest.Mock
    remove: jest.Mock
  }
  let lessonRepository: {
    create: jest.Mock
    save: jest.Mock
    findOne: jest.Mock
    find: jest.Mock
    delete: jest.Mock
    remove: jest.Mock
  }
  let enrollmentRepository: {
    create: jest.Mock
    save: jest.Mock
    findOne: jest.Mock
    find: jest.Mock
    delete: jest.Mock
  }
  let progressRepository: {
    create: jest.Mock
    save: jest.Mock
    findOne: jest.Mock
    find: jest.Mock
    delete: jest.Mock
  }

  beforeEach(async () => {
    queryBuilder = {
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([course]),
    }

    courseRepository = {
      create: jest.fn((data) => ({ id: 99, ...data })),
      save: jest.fn(async (entity) => entity),
      findOne: jest.fn().mockResolvedValue(course),
      find: jest.fn().mockResolvedValue([course]),
      createQueryBuilder: jest.fn(() => queryBuilder),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
      remove: jest.fn(async (entity) => entity),
    }
    lessonRepository = {
      create: jest.fn((data) => ({ id: 22, ...data })),
      save: jest.fn(async (entity) => entity),
      findOne: jest.fn().mockResolvedValue(lesson),
      find: jest.fn().mockResolvedValue([lesson]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
      remove: jest.fn(async (entity) => entity),
    }
    enrollmentRepository = {
      create: jest.fn((data) => data),
      save: jest.fn(async (entities) => entities),
      findOne: jest.fn().mockResolvedValue(enrollment),
      find: jest.fn().mockResolvedValue([enrollment]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    }
    progressRepository = {
      create: jest.fn((data) => ({ id: 33, ...data })),
      save: jest.fn(async (entity) => entity),
      findOne: jest.fn().mockResolvedValue(null),
      find: jest.fn().mockResolvedValue([]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ElearningService,
        {
          provide: getRepositoryToken(Course),
          useValue: courseRepository,
        },
        {
          provide: getRepositoryToken(Lesson),
          useValue: lessonRepository,
        },
        {
          provide: getRepositoryToken(Enrollment),
          useValue: enrollmentRepository,
        },
        {
          provide: getRepositoryToken(LessonProgress),
          useValue: progressRepository,
        },
        {
          provide: getRepositoryToken(Student),
          useValue: {
            find: jest.fn().mockResolvedValue([{ id: 12 }]),
            findOne: jest.fn().mockResolvedValue({ id: 12, class_id: null }),
          },
        },
        { provide: getRepositoryToken(ClassEntity), useValue: {} },
        { provide: getRepositoryToken(Subject), useValue: {} },
      ],
    }).compile()

    service = module.get<ElearningService>(ElearningService)
  })

  it('forbids a student account with no linked student record', async () => {
    await expect(service.getCourse(7, unlinkedStudent)).rejects.toThrow(
      'No student record is linked to this account',
    )
    await expect(service.getCourse(7, unlinkedStudent)).rejects.toBeInstanceOf(
      ForbiddenException,
    )
  })

  it('forbids a student reading a course they are not enrolled in', async () => {
    enrollmentRepository.findOne.mockResolvedValue(null)

    await expect(service.getCourse(7, linkedStudent)).rejects.toBeInstanceOf(
      ForbiddenException,
    )
  })

  it('lets any student open a published course that is open to all classes', async () => {
    enrollmentRepository.findOne.mockResolvedValue(null)
    courseRepository.findOne.mockResolvedValue({
      id: 7,
      title: 'Algebra',
      subject_id: 3,
      class_id: null,
      status: 'published',
    })

    await expect(service.getCourse(7, linkedStudent)).resolves.toMatchObject({
      id: 7,
      class_id: null,
    })
  })

  it('still blocks a published class course for a student in another class', async () => {
    enrollmentRepository.findOne.mockResolvedValue(null)
    courseRepository.findOne.mockResolvedValue({
      id: 7,
      title: 'Algebra',
      subject_id: 3,
      class_id: 9,
      status: 'published',
    })

    await expect(service.getCourse(7, linkedStudent)).rejects.toBeInstanceOf(
      ForbiddenException,
    )
  })

  it('lists published all-classes courses for a student without enrollment', async () => {
    enrollmentRepository.findOne.mockResolvedValue(null)

    await service.listCourses(linkedStudent)

    expect(queryBuilder.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('course.class_id IS NULL'),
      expect.objectContaining({ studentId: 12 }),
    )
  })

  it('lets a student self-enroll in a published all-classes course', async () => {
    courseRepository.findOne.mockResolvedValue({
      id: 7,
      title: 'Algebra',
      subject_id: 3,
      class_id: null,
      status: 'published',
    })
    enrollmentRepository.findOne.mockResolvedValue(null)

    const result = await service.selfEnroll(7, linkedStudent)

    expect(enrollmentRepository.save).toHaveBeenCalled()
    expect(result).toEqual(
      expect.objectContaining({ course_id: 7, student_id: 12 }),
    )
  })

  it('rejects self-enrollment in a course limited to another class', async () => {
    courseRepository.findOne.mockResolvedValue({
      id: 7,
      title: 'Algebra',
      subject_id: 3,
      class_id: 9,
      status: 'published',
    })
    enrollmentRepository.findOne.mockResolvedValue(null)

    await expect(service.selfEnroll(7, linkedStudent)).rejects.toBeInstanceOf(
      ForbiddenException,
    )
  })

  it('lets a manager create a course', async () => {
    const result = await service.createCourse(
      { title: 'Algebra', subject_id: 3, year: 2026 },
      manager,
    )

    expect(courseRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Algebra',
        subject_id: 3,
        year: 2026,
        status: 'draft',
      }),
    )
    expect(courseRepository.save).toHaveBeenCalledTimes(1)
    expect(result).toEqual(expect.objectContaining({ id: 99, title: 'Algebra' }))
  })

  it('lists enrollments for a manager', async () => {
    const result = await service.listEnrollments(7, manager)

    expect(courseRepository.findOne).toHaveBeenCalledWith({ where: { id: 7 } })
    expect(enrollmentRepository.find).toHaveBeenCalledWith({
      where: { course_id: 7 },
    })
    expect(result).toEqual([enrollment])
  })

  it('forbids a student from listing enrollments', async () => {
    await expect(service.listEnrollments(7, linkedStudent)).rejects.toBeInstanceOf(
      ForbiddenException,
    )

    expect(enrollmentRepository.find).not.toHaveBeenCalled()
  })

  it('rejects a video lesson without content_url', async () => {
    await expect(
      service.createLesson(7, { title: 'Clip', type: 'video' }, manager),
    ).rejects.toBeInstanceOf(BadRequestException)

    expect(lessonRepository.save).not.toHaveBeenCalled()
  })

  it('upserts progress once on first update', async () => {
    const result = await service.updateProgress(
      21,
      linkedStudent,
      { completed: true, seconds_watched: 1080 },
    )

    expect(progressRepository.findOne).toHaveBeenCalledTimes(1)
    expect(progressRepository.save).toHaveBeenCalledTimes(1)
    expect(result).toEqual(
      expect.objectContaining({ completed: true, seconds_watched: 1080 }),
    )
  })
})
