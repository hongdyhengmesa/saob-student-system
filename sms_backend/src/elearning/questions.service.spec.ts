import { BadRequestException, ConflictException } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'

import { UserEntity } from '../users/entities/user.entity'

import { Course } from './entities/course.entity'
import { AssessmentQuestion } from './entities/assessment-question.entity'
import { AttemptAnswer } from './entities/attempt-answer.entity'
import { Question } from './entities/question.entity'
import { QuestionOption } from './entities/question-option.entity'
import { TeacherSubject } from '../teacher-subjects/entities/teacher-subject.entity'
import { QuestionsService } from './questions.service'

const manager = { role_id: 1 } as UserEntity
const course = { id: 7 } as Course

const createDto = (correctCount: number) => ({
  course_id: 7,
  prompt: 'What is 2 + 2?',
  options: [
    { label: '4', is_correct: correctCount > 0 },
    { label: '5', is_correct: correctCount > 1 },
    { label: '6', is_correct: correctCount > 2 },
  ],
})

describe('QuestionsService', () => {
  let service: QuestionsService
  let questionRepository: {
    create: jest.Mock
    save: jest.Mock
    findOne: jest.Mock
    find: jest.Mock
    delete: jest.Mock
  }
  let optionRepository: { create: jest.Mock; delete: jest.Mock }
  let usageRepositories: { count: jest.Mock }

  beforeEach(async () => {
    questionRepository = {
      create: jest.fn((data) => ({ id: 3, ...data })),
      save: jest.fn(async (entity) => entity),
      findOne: jest.fn().mockResolvedValue({ id: 3, options: [] }),
      find: jest.fn().mockResolvedValue([]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    }
    optionRepository = {
      create: jest.fn((data) => data),
      delete: jest.fn().mockResolvedValue({ affected: 2 }),
    }
    usageRepositories = { count: jest.fn().mockResolvedValue(0) }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionsService,
        { provide: getRepositoryToken(Question), useValue: questionRepository },
        { provide: getRepositoryToken(QuestionOption), useValue: optionRepository },
        { provide: getRepositoryToken(Course), useValue: { findOne: jest.fn().mockResolvedValue(course) } },
        { provide: getRepositoryToken(AssessmentQuestion), useValue: { count: usageRepositories.count } },
        { provide: getRepositoryToken(AttemptAnswer), useValue: { count: usageRepositories.count } },
        { provide: getRepositoryToken(TeacherSubject), useValue: { findOne: jest.fn() } },
      ],
    }).compile()

    service = module.get<QuestionsService>(QuestionsService)
  })

  it('rejects a question without exactly one correct option', async () => {
    await expect(service.create(createDto(0), manager)).rejects.toBeInstanceOf(
      BadRequestException,
    )
    await expect(service.create(createDto(2), manager)).rejects.toThrow(
      'exactly one correct answer',
    )
    expect(questionRepository.save).not.toHaveBeenCalled()
  })

  it('stores the correct flag with each option', async () => {
    await service.create(createDto(1), manager)

    expect(questionRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        points: 1,
        type: 'single_choice',
        options: expect.arrayContaining([
          expect.objectContaining({ label: '4', is_correct: true, sort_order: 0 }),
          expect.objectContaining({ label: '5', is_correct: false, sort_order: 1 }),
        ]),
      }),
    )
  })

  it('requires a mixed answer key for multiple-choice questions', async () => {
    await expect(
      service.create({ ...createDto(2), type: 'multiple_choice' }, manager),
    ).resolves.toBeDefined()

    await expect(
      service.create({ ...createDto(3), type: 'multiple_choice' }, manager),
    ).rejects.toThrow('at least one correct and one incorrect answer')
    await expect(
      service.create({ ...createDto(0), type: 'multiple_choice' }, manager),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('stores a long answer with its expected answer and no options', async () => {
    await service.create(
      {
        course_id: 7,
        type: 'long_answer',
        prompt: 'Explain your answer.',
        expected_answer: '  Show each step.  ',
      },
      manager,
    )

    expect(questionRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'long_answer',
        expected_answer: 'Show each step.',
        options: [],
      }),
    )
  })

  it('stores and updates an optional formula note', async () => {
    await service.create(
      { ...createDto(1), formula_note: '  Area = pi * r^2  ' },
      manager,
    )
    expect(questionRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ formula_note: 'Area = pi * r^2' }),
    )

    questionRepository.findOne.mockResolvedValue({
      id: 3,
      type: 'single_choice',
      options: [{ id: 11, is_correct: true }, { id: 12, is_correct: false }],
    })
    await service.update(3, { formula_note: '  V = I * R  ' }, manager)
    expect(questionRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ formula_note: 'V = I * R' }),
    )
  })

  it('requires an expected answer and clears options when switching to long answer', async () => {
    questionRepository.findOne.mockResolvedValue({
      id: 3,
      type: 'single_choice',
      options: [{ id: 11, is_correct: true }],
    })

    await expect(
      service.update(3, { type: 'long_answer' }, manager),
    ).rejects.toThrow('expected_answer is required')

    await service.update(
      3,
      { type: 'long_answer', expected_answer: 'x = 3' },
      manager,
    )

    expect(optionRepository.delete).toHaveBeenCalledWith({ question_id: 3 })
    expect(questionRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'long_answer', expected_answer: 'x = 3' }),
    )
  })

  it('blocks deletion while the question is attached to an assessment', async () => {
    usageRepositories.count.mockResolvedValueOnce(1)

    await expect(service.remove(3, manager)).rejects.toBeInstanceOf(
      ConflictException,
    )
    expect(questionRepository.delete).not.toHaveBeenCalled()
  })
})
