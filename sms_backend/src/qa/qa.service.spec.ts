import { ForbiddenException, NotFoundException } from '@nestjs/common'
import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'

import { Course } from '../elearning/entities/course.entity'
import { Lesson } from '../elearning/entities/lesson.entity'
import { NotificationsService } from '../notifications/notifications.service'
import { Student } from '../students/entities/student.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { UserEntity } from '../users/entities/user.entity'

import { QaAnswer } from './entities/qa-answer.entity'
import { QaNotification } from './entities/qa-notification.entity'
import { QaQuestion } from './entities/qa-question.entity'
import { QaReport } from './entities/qa-report.entity'
import { QaVote } from './entities/qa-vote.entity'
import { QaService } from './qa.service'

const studentUser = { id: 20, role_id: 5, student_id: 10 } as UserEntity
const otherStudentUser = { id: 21, role_id: 5, student_id: 11 } as UserEntity
const teacherUser = { id: 30, role_id: 2, student_id: null } as UserEntity

const question = {
  id: 1,
  student_id: 10,
  class_id: 5,
  subject_id: 3,
  course_id: null,
  lesson_id: null,
  title: 'How do I solve this?',
  body: 'I am stuck on step two.',
  status: 'open',
  accepted_answer_id: null,
  answer_count: 0,
  vote_count: 0,
  view_count: 0,
  is_hidden: false,
  hidden_by: null,
  hidden_reason: null,
  created_at: new Date('2026-12-01T00:00:00.000Z'),
  updated_at: new Date('2026-12-01T00:00:00.000Z'),
  last_activity_at: new Date('2026-12-01T00:00:00.000Z'),
  student: {
    id: 10,
    first_name: 'Dara',
    last_name: 'Sok',
    class_id: 5,
  },
  subject: { id: 3, name: 'Mathematics', code: 'MATH', emoji: '📘' },
  studentClass: { id: 5, name: '7A' },
} as unknown as QaQuestion

const answer = {
  id: 2,
  question_id: 1,
  author_user_id: 20,
  body: 'Try squaring both sides.',
  is_accepted: false,
  is_verified: false,
  verified_by: null,
  verified_at: null,
  vote_count: 0,
  is_hidden: false,
  hidden_by: null,
  hidden_reason: null,
  created_at: new Date('2026-12-01T01:00:00.000Z'),
  updated_at: new Date('2026-12-01T01:00:00.000Z'),
  author: {
    id: 20,
    role_id: 5,
    student_id: 10,
    username: 'dara',
    full_name: 'Dara Sok',
    student: {
      id: 10,
      first_name: 'Dara',
      last_name: 'Sok',
      class_id: 5,
    },
  },
} as unknown as QaAnswer

const report = {
  id: 5,
  reporter_user_id: 21,
  target_type: 'answer',
  target_id: 2,
  reason: 'spam',
  details: null,
  status: 'pending',
  reviewed_by: null,
  reviewed_at: null,
  created_at: new Date('2026-12-02T00:00:00.000Z'),
  updated_at: new Date('2026-12-02T00:00:00.000Z'),
  reporter: {
    id: 21,
    role_id: 5,
    student_id: 11,
    username: 'peer',
    full_name: 'Peer One',
    student: { id: 11, first_name: 'Peer', last_name: 'One', class_id: 5 },
  },
} as unknown as QaReport

const notification = {
  id: 7,
  user_id: 20,
  type: 'answer',
  question_id: 1,
  answer_id: 2,
  actor_user_id: 21,
  is_read: false,
  created_at: new Date('2026-12-02T00:00:00.000Z'),
  actor: {
    id: 21,
    role_id: 5,
    student_id: 11,
    username: 'peer',
    full_name: 'Peer One',
    student: { id: 11, first_name: 'Peer', last_name: 'One', class_id: 5 },
  },
} as unknown as QaNotification

function makeQueryBuilder(overrides: Record<string, unknown> = {}) {
  const builder: Record<string, jest.Mock> = {
    leftJoinAndSelect: jest.fn(),
    select: jest.fn(),
    addSelect: jest.fn(),
    where: jest.fn(),
    andWhere: jest.fn(),
    orderBy: jest.fn(),
    addOrderBy: jest.fn(),
    groupBy: jest.fn(),
    skip: jest.fn(),
    take: jest.fn(),
    getOne: jest.fn().mockResolvedValue(question),
    getMany: jest.fn().mockResolvedValue([answer]),
    getManyAndCount: jest.fn().mockResolvedValue([[question], 1]),
    getRawMany: jest.fn().mockResolvedValue([]),
  }

  Object.entries(overrides).forEach(([key, value]) => {
    builder[key] = value as jest.Mock
  })

  Object.values(builder).forEach((method) => {
    if (typeof method === 'function') method.mockReturnThis?.()
  })

  // Terminal methods must return values, not the builder.
  builder.getOne = (overrides.getOne as jest.Mock) || jest.fn().mockResolvedValue(question)
  builder.getMany =
    (overrides.getMany as jest.Mock) || jest.fn().mockResolvedValue([answer])
  builder.getManyAndCount =
    (overrides.getManyAndCount as jest.Mock) ||
    jest.fn().mockResolvedValue([[question], 1])
  builder.getRawMany =
    (overrides.getRawMany as jest.Mock) || jest.fn().mockResolvedValue([])

  return builder
}

describe('QaService', () => {
  let service: QaService
  let questionBuilder: ReturnType<typeof makeQueryBuilder>
  let answerBuilder: ReturnType<typeof makeQueryBuilder>
  let questionRepository: {
    createQueryBuilder: jest.Mock
    create: jest.Mock
    save: jest.Mock
    remove: jest.Mock
    update: jest.Mock
    increment: jest.Mock
    findOne: jest.Mock
    find: jest.Mock
    manager: { transaction: jest.Mock }
  }
  let answerRepository: {
    createQueryBuilder: jest.Mock
    create: jest.Mock
    save: jest.Mock
    remove: jest.Mock
    update: jest.Mock
    findOne: jest.Mock
    find: jest.Mock
  }
  let voteRepository: {
    findOne: jest.Mock
    find: jest.Mock
    create: jest.Mock
    save: jest.Mock
    remove: jest.Mock
    delete: jest.Mock
  }
  let reportRepository: {
    findOne: jest.Mock
    findAndCount: jest.Mock
    count: jest.Mock
    create: jest.Mock
    save: jest.Mock
    update: jest.Mock
    delete: jest.Mock
  }
  let notificationRepository: {
    find: jest.Mock
    count: jest.Mock
    create: jest.Mock
    save: jest.Mock
    update: jest.Mock
    delete: jest.Mock
  }
  let studentRepository: { findOne: jest.Mock }
  let subjectRepository: { findOne: jest.Mock; find: jest.Mock }
  let userRepository: { findOne: jest.Mock }

  beforeEach(async () => {
    questionBuilder = makeQueryBuilder()
    answerBuilder = makeQueryBuilder()

    const manager = {
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    }

    questionRepository = {
      createQueryBuilder: jest.fn(() => questionBuilder),
      create: jest.fn((data) => ({ id: 1, ...data })),
      save: jest.fn(async (entity) => entity),
      remove: jest.fn().mockResolvedValue({ affected: 1 }),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      increment: jest.fn().mockResolvedValue({ affected: 1 }),
      findOne: jest.fn().mockResolvedValue(question),
      find: jest.fn().mockResolvedValue([question]),
      manager: {
        transaction: jest.fn(async (callback) => callback(manager)),
      },
    }

    answerRepository = {
      createQueryBuilder: jest.fn(() => answerBuilder),
      create: jest.fn((data) => ({ id: 2, ...data })),
      save: jest.fn(async (entity) => entity),
      remove: jest.fn().mockResolvedValue({ affected: 1 }),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      findOne: jest.fn().mockResolvedValue(answer),
      find: jest.fn().mockResolvedValue([answer]),
    }

    voteRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn((data) => ({ id: 1, ...data })),
      save: jest.fn(async (entity) => entity),
      remove: jest.fn().mockResolvedValue({ affected: 1 }),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    }

    reportRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      findAndCount: jest.fn().mockResolvedValue([[], 0]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn((data) => ({ id: 5, ...data })),
      save: jest.fn(async (entity) => entity),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    }

    notificationRepository = {
      find: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn((data) => ({ id: 7, ...data })),
      save: jest.fn(async (entity) => entity),
      update: jest.fn().mockResolvedValue({ affected: 0 }),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    }

    studentRepository = {
      findOne: jest.fn().mockResolvedValue({
        id: 10,
        first_name: 'Dara',
        last_name: 'Sok',
        class_id: 5,
      }),
    }

    subjectRepository = {
      findOne: jest.fn().mockResolvedValue({
        id: 3,
        name: 'Mathematics',
        code: 'MATH',
        emoji: '📘',
      }),
      find: jest.fn().mockResolvedValue([
        { id: 3, name: 'Mathematics', code: 'MATH', emoji: '📘' },
      ]),
    }

    userRepository = {
      findOne: jest.fn().mockResolvedValue({
        id: 20,
        role_id: 5,
        student_id: 10,
      }),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QaService,
        { provide: getRepositoryToken(QaQuestion), useValue: questionRepository },
        { provide: getRepositoryToken(QaAnswer), useValue: answerRepository },
        { provide: getRepositoryToken(QaVote), useValue: voteRepository },
        { provide: getRepositoryToken(QaReport), useValue: reportRepository },
        {
          provide: getRepositoryToken(QaNotification),
          useValue: notificationRepository,
        },
        { provide: getRepositoryToken(Student), useValue: studentRepository },
        { provide: getRepositoryToken(Subject), useValue: subjectRepository },
        {
          provide: getRepositoryToken(Course),
          useValue: { findOne: jest.fn().mockResolvedValue(null) },
        },
        {
          provide: getRepositoryToken(Lesson),
          useValue: { findOne: jest.fn().mockResolvedValue(null) },
        },
        { provide: getRepositoryToken(UserEntity), useValue: userRepository },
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

    service = module.get<QaService>(QaService)
  })

  it('scopes student question lists to their class and hides moderated content', async () => {
    await service.listQuestions(studentUser)

    expect(questionBuilder.andWhere).toHaveBeenCalledWith(
      'question.class_id = :classId',
      { classId: 5 },
    )
    expect(questionBuilder.andWhere).toHaveBeenCalledWith(
      'question.is_hidden = false',
    )
  })

  it('uses the linked student class when creating a question', async () => {
    await service.createQuestion(
      {
        subject_id: 3,
        title: '  Help with fractions  ',
        body: 'I get stuck when the denominators differ.',
      },
      studentUser,
    )

    expect(questionRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        student_id: 10,
        class_id: 5,
        subject_id: 3,
        title: 'Help with fractions',
        status: 'open',
      }),
    )
  })

  it('rejects questions for an unknown subject', async () => {
    subjectRepository.findOne.mockResolvedValueOnce(null)

    await expect(
      service.createQuestion(
        { subject_id: 999, title: 'Help', body: 'Please help' },
        studentUser,
      ),
    ).rejects.toThrow('Subject was not found')
  })

  it('counts a new answer and moves an open question to answered', async () => {
    await service.createAnswer(1, { body: '  Try this method.  ' }, studentUser)

    expect(answerRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        question_id: 1,
        author_user_id: 20,
        body: 'Try this method.',
      }),
    )
    expect(questionRepository.update).toHaveBeenCalledWith(1, {
      answer_count: 1,
      status: 'answered',
      last_activity_at: expect.any(Date),
    })
  })

  it('notifies the question author when another user answers', async () => {
    await service.createAnswer(1, { body: 'Try this method.' }, otherStudentUser)

    expect(notificationRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 20,
        type: 'answer',
        question_id: 1,
        answer_id: 2,
        actor_user_id: 21,
        is_read: false,
      }),
    )
  })

  it('only lets the question author accept an answer', async () => {
    await expect(service.acceptAnswer(2, otherStudentUser)).rejects.toThrow(
      ForbiddenException,
    )
  })

  it('marks the accepted answer and resolves the question', async () => {
    await service.acceptAnswer(2, studentUser)

    expect(questionRepository.manager.transaction).toHaveBeenCalled()
  })

  it('lets the answer author delete it and clears the accepted answer', async () => {
    answerRepository.findOne.mockResolvedValueOnce({
      ...answer,
      is_accepted: true,
    })
    questionRepository.findOne.mockResolvedValueOnce({
      ...question,
      answer_count: 1,
      accepted_answer_id: 2,
      status: 'resolved',
    })

    await service.deleteAnswer(2, studentUser)

    expect(answerRepository.remove).toHaveBeenCalled()
    expect(questionRepository.update).toHaveBeenCalledWith(1, {
      answer_count: 0,
      accepted_answer_id: null,
      status: 'open',
      last_activity_at: expect.any(Date),
    })
  })

  it('refuses answer deletion by a different user', async () => {
    await expect(service.deleteAnswer(2, otherStudentUser)).rejects.toThrow(
      ForbiddenException,
    )
  })

  it('requires staff to moderate content', async () => {
    await expect(
      service.moderateQuestion(1, { hidden: true }, studentUser),
    ).rejects.toThrow(ForbiddenException)
  })

  it('hides a question and records the moderator', async () => {
    await service.moderateQuestion(
      1,
      { hidden: true, reason: 'Off topic' },
      teacherUser,
    )

    expect(questionRepository.update).toHaveBeenCalledWith(1, {
      is_hidden: true,
      hidden_by: 30,
      hidden_reason: 'Off topic',
    })
  })

  it('toggles a question vote on and reports the new total', async () => {
    const result = await service.voteQuestion(1, otherStudentUser)

    expect(voteRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        target_type: 'question',
        target_id: 1,
        user_id: 21,
      }),
    )
    expect(questionRepository.update).toHaveBeenCalledWith(1, { vote_count: 1 })
    expect(result).toEqual({
      target_type: 'question',
      target_id: 1,
      voted: true,
      vote_count: 1,
    })
  })

  it('removes an existing question vote', async () => {
    voteRepository.findOne.mockResolvedValueOnce({
      id: 9,
      target_type: 'question',
      target_id: 1,
      user_id: 21,
    })
    questionBuilder.getOne.mockResolvedValueOnce({ ...question, vote_count: 1 })

    const result = await service.voteQuestion(1, otherStudentUser)

    expect(voteRepository.remove).toHaveBeenCalled()
    expect(questionRepository.update).toHaveBeenCalledWith(1, { vote_count: 0 })
    expect(result.voted).toBe(false)
  })

  it('does not let a student vote on their own question', async () => {
    await expect(service.voteQuestion(1, studentUser)).rejects.toThrow(
      ForbiddenException,
    )
  })

  it('does not let a user vote on their own answer', async () => {
    await expect(service.voteAnswer(2, studentUser)).rejects.toThrow(
      ForbiddenException,
    )
  })

  it('marks own content as not votable in the detail view', async () => {
    const detail = await service.getQuestion(1, studentUser)

    expect(detail.can_vote).toBe(false)
    expect((detail.answers as Array<{ can_vote: boolean }>)[0].can_vote).toBe(
      false,
    )
  })

  it('toggles an answer vote', async () => {
    const result = await service.voteAnswer(2, otherStudentUser)

    expect(voteRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        target_type: 'answer',
        target_id: 2,
        user_id: 21,
      }),
    )
    expect(answerRepository.update).toHaveBeenCalledWith(2, { vote_count: 1 })
    expect(result.voted).toBe(true)
  })

  it('lets teaching staff verify an answer and notifies the author', async () => {
    await service.verifyAnswer(2, { verified: true }, teacherUser)

    expect(answerRepository.update).toHaveBeenCalledWith(2, {
      is_verified: true,
      verified_by: 30,
      verified_at: expect.any(Date),
    })
    expect(notificationRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: 20,
        type: 'verified',
        question_id: 1,
        answer_id: 2,
        actor_user_id: 30,
      }),
    )
  })

  it('does not let staff verify their own answer', async () => {
    answerRepository.findOne.mockResolvedValueOnce({
      ...answer,
      author_user_id: 30,
    })

    await expect(
      service.verifyAnswer(2, { verified: true }, teacherUser),
    ).rejects.toThrow(ForbiddenException)
  })

  it('rejects verification by non-teaching users', async () => {
    await expect(
      service.verifyAnswer(2, { verified: true }, studentUser),
    ).rejects.toThrow(ForbiddenException)
  })

  it('creates a report against another user answer', async () => {
    const created = await service.createReport(
      { target_type: 'answer', target_id: 2, reason: 'spam' },
      otherStudentUser,
    )

    expect(reportRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        reporter_user_id: 21,
        target_type: 'answer',
        target_id: 2,
        reason: 'spam',
        status: 'pending',
      }),
    )
    expect(created).toEqual(expect.objectContaining({ id: 5, status: 'pending' }))
  })

  it('refuses to report your own content', async () => {
    await expect(
      service.createReport(
        { target_type: 'answer', target_id: 2, reason: 'spam' },
        studentUser,
      ),
    ).rejects.toThrow('You cannot report your own answer')
  })

  it('auto-hides content at the report threshold', async () => {
    reportRepository.count.mockResolvedValueOnce(3)

    await service.createReport(
      { target_type: 'answer', target_id: 2, reason: 'abuse' },
      otherStudentUser,
    )

    expect(answerRepository.update).toHaveBeenCalledWith(2, {
      is_hidden: true,
      hidden_by: null,
      hidden_reason: 'Auto-hidden after multiple reports',
    })
  })

  it('lists the moderation queue with target previews for staff', async () => {
    reportRepository.findAndCount.mockResolvedValueOnce([[report], 1])
    answerRepository.find.mockResolvedValueOnce([
      { ...answer, question: { id: 1, title: 'How do I solve this?' } },
    ])

    const result = await service.listReports(teacherUser)

    expect(result.total).toBe(1)
    expect(result.reports[0]).toEqual(
      expect.objectContaining({
        id: 5,
        target: expect.objectContaining({
          type: 'answer',
          question_title: 'How do I solve this?',
        }),
      }),
    )
  })

  it('requires staff access to the moderation queue', async () => {
    await expect(service.listReports(studentUser)).rejects.toThrow(
      ForbiddenException,
    )
  })

  it('resolves a report and applies the moderation action', async () => {
    reportRepository.findOne.mockResolvedValueOnce(report)

    await service.resolveReport(5, { status: 'resolved', hidden: true }, teacherUser)

    expect(answerRepository.update).toHaveBeenCalledWith(2, {
      is_hidden: true,
      hidden_by: 30,
      hidden_reason: 'Hidden while reviewing reports',
    })
    expect(reportRepository.update).toHaveBeenCalledWith(5, {
      status: 'resolved',
      reviewed_by: 30,
      reviewed_at: expect.any(Date),
    })
  })

  it('lists notifications with the related question title', async () => {
    notificationRepository.find.mockResolvedValueOnce([notification])
    notificationRepository.count.mockResolvedValueOnce(1)

    const result = await service.listNotifications(studentUser)

    expect(result.unread_count).toBe(1)
    expect(result.notifications[0]).toEqual(
      expect.objectContaining({
        id: 7,
        type: 'answer',
        question_title: 'How do I solve this?',
        actor: expect.objectContaining({ name: 'Peer One' }),
      }),
    )
  })

  it('marks all notifications as read', async () => {
    notificationRepository.update.mockResolvedValueOnce({ affected: 2 })

    const result = await service.markNotificationsRead(studentUser)

    expect(notificationRepository.update).toHaveBeenCalledWith(
      { user_id: 20, is_read: false },
      { is_read: true },
    )
    expect(result).toEqual({ updated: 2 })
  })

  it('returns subject counts for the filter chips', async () => {
    questionBuilder.getRawMany.mockResolvedValueOnce([
      { subject_id: 3, count: 4 },
    ])

    const subjects = await service.listSubjects(studentUser)

    expect(subjects).toEqual([
      {
        id: 3,
        name: 'Mathematics',
        code: 'MATH',
        emoji: '📘',
        question_count: 4,
      },
    ])
  })

  it('throws when a question cannot be found for the viewer', async () => {
    questionBuilder.getOne.mockResolvedValueOnce(null)

    await expect(service.getQuestion(404, studentUser)).rejects.toThrow(
      NotFoundException,
    )
  })
})
