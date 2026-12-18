import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { UserEntity } from '../users/entities/user.entity';

import { AssessmentsService } from './assessments.service';
import { Assessment } from './entities/assessment.entity';
import { AssessmentAssignment } from './entities/assessment-assignment.entity';
import { AssessmentQuestion } from './entities/assessment-question.entity';
import { AssessmentAttempt } from './entities/assessment-attempt.entity';
import { AssessmentStudentAssignment } from './entities/assessment-student-assignment.entity';
import { AttemptAnswer } from './entities/attempt-answer.entity';
import { Course } from './entities/course.entity';
import { Enrollment } from './entities/enrollment.entity';
import { Question } from './entities/question.entity';
import { Student } from '../students/entities/student.entity';

const manager = { role_id: 1 } as UserEntity;
const student = { role_id: 5, student_id: 12 } as UserEntity;
const otherStudent = { role_id: 5, student_id: 13 } as UserEntity;

const assessment = {
  id: 5,
  course_id: 7,
  kind: 'exam',
  title: 'Midterm',
  description: null,
  starts_at: null,
  ends_at: null,
  open_days: null,
  duration_minutes: 20,
  passing_score: 1,
  max_attempts: null,
  is_published: true,
  show_score: true,
  published_at: new Date('2026-01-01T00:00:00.000Z'),
} as Assessment;

const assignment = {
  ...assessment,
  id: 6,
  kind: 'assignment',
  title: 'Homework 1',
  duration_minutes: null,
  passing_score: null,
  published_at: new Date('2026-01-02T00:00:00.000Z'),
} as Assessment;

const choiceQuestion = {
  id: 1,
  assessment_id: 5,
  question_id: 3,
  points: 2,
  sort_order: 0,
  question: {
    id: 3,
    type: 'single_choice',
    prompt: 'What is 2 + 2?',
    expected_answer: null,
    formula_note: '2 + 2 = 4',
    options: [
      { id: 11, label: '4', is_correct: true, sort_order: 0 },
      { id: 12, label: '5', is_correct: false, sort_order: 1 },
    ],
  },
} as unknown as AssessmentQuestion;

const multipleQuestion = {
  id: 2,
  assessment_id: 5,
  question_id: 4,
  points: 3,
  sort_order: 1,
  question: {
    id: 4,
    type: 'multiple_choice',
    prompt: 'Which numbers are even?',
    expected_answer: null,
    options: [
      { id: 21, label: '2', is_correct: true, sort_order: 0 },
      { id: 22, label: '3', is_correct: false, sort_order: 1 },
      { id: 23, label: '4', is_correct: true, sort_order: 2 },
    ],
  },
} as unknown as AssessmentQuestion;

const longQuestion = {
  id: 3,
  assessment_id: 5,
  question_id: 6,
  points: 4,
  sort_order: 2,
  question: {
    id: 6,
    type: 'long_answer',
    prompt: 'Explain your answer.',
    expected_answer: 'Show each step.',
    options: [],
  },
} as unknown as AssessmentQuestion;

const newAttempt = {
  id: 99,
  assessment_id: 5,
  student_id: 12,
  attempt_number: 1,
  status: 'in_progress',
  started_at: new Date(),
  expires_at: null,
  submitted_at: null,
  score: null,
  max_score: null,
  passed: false,
} as AssessmentAttempt;

describe('AssessmentsService', () => {
  let service: AssessmentsService;
  let assessmentRepository: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    find: jest.Mock;
  };
  let attemptRepository: {
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    count: jest.Mock;
    find: jest.Mock;
  };
  let answerRepository: {
    find: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    delete: jest.Mock;
  };
  let assessmentQuestionRepository: {
    find: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    delete: jest.Mock;
    remove: jest.Mock;
  };
  let enrollmentRepository: { findOne: jest.Mock; find: jest.Mock };
  let courseRepository: { findOne: jest.Mock; find: jest.Mock };
  let studentAssignmentRepository: {
    find: jest.Mock;
    findOne: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
    delete: jest.Mock;
    createQueryBuilder: jest.Mock;
  };
  let assignmentRepository: {
    find: jest.Mock;
    delete: jest.Mock;
    create: jest.Mock;
    save: jest.Mock;
  };
  let questionsRepository: { find: jest.Mock };

  beforeEach(async () => {
    assessmentRepository = {
      findOne: jest.fn().mockResolvedValue({ ...assessment }),
      create: jest.fn((data) => ({ id: 5, ...data })),
      save: jest.fn(async (entity) => entity),
      find: jest.fn().mockResolvedValue([assessment]),
    };
    attemptRepository = {
      findOne: jest.fn().mockImplementation(async () => ({ ...newAttempt })),
      create: jest.fn((data) => ({ id: 99, ...data })),
      save: jest.fn(async (entity) => entity),
      count: jest.fn().mockResolvedValue(0),
      find: jest.fn().mockResolvedValue([]),
    };
    answerRepository = {
      find: jest.fn().mockResolvedValue([]),
      create: jest.fn((data) => data),
      save: jest.fn(async (entities) => entities),
      delete: jest.fn().mockResolvedValue({ affected: 0 }),
    };
    assessmentQuestionRepository = {
      find: jest.fn().mockResolvedValue([choiceQuestion]),
      findOne: jest.fn(),
      create: jest.fn((data) => data),
      save: jest.fn(async (entities) => entities),
      delete: jest.fn(),
      remove: jest.fn(),
    };
    enrollmentRepository = {
      findOne: jest
        .fn()
        .mockResolvedValue({ id: 1, course_id: 7, student_id: 12 }),
      find: jest.fn().mockResolvedValue([{ course_id: 7 }]),
    };
    courseRepository = {
      findOne: jest.fn().mockResolvedValue({ id: 7 }),
      find: jest.fn().mockResolvedValue([]),
    };
    assignmentRepository = {
      find: jest.fn().mockResolvedValue([
        {
          assessment_id: 5,
          course_id: 7,
          assigned_at: new Date(Date.now() - 60_000),
        },
      ]),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
      create: jest.fn((data) => data),
      save: jest.fn(async (rows) => rows),
    };
    studentAssignmentRepository = {
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data) => data),
      save: jest.fn(async (rows) => rows),
      delete: jest.fn().mockResolvedValue({ affected: 0 }),
      createQueryBuilder: jest.fn(() => ({
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
      })),
    };
    questionsRepository = { find: jest.fn().mockResolvedValue([]) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AssessmentsService,
        {
          provide: getRepositoryToken(Assessment),
          useValue: assessmentRepository,
        },
        {
          provide: getRepositoryToken(AssessmentAssignment),
          useValue: assignmentRepository,
        },
        {
          provide: getRepositoryToken(AssessmentStudentAssignment),
          useValue: studentAssignmentRepository,
        },
        {
          provide: getRepositoryToken(AssessmentQuestion),
          useValue: assessmentQuestionRepository,
        },
        {
          provide: getRepositoryToken(AssessmentAttempt),
          useValue: attemptRepository,
        },
        {
          provide: getRepositoryToken(AttemptAnswer),
          useValue: answerRepository,
        },
        {
          provide: getRepositoryToken(Question),
          useValue: questionsRepository,
        },
        { provide: getRepositoryToken(Course), useValue: courseRepository },
        {
          provide: getRepositoryToken(Enrollment),
          useValue: enrollmentRepository,
        },
        {
          provide: getRepositoryToken(Student),
          useValue: {
            findOne: jest.fn().mockResolvedValue(null),
            find: jest.fn().mockResolvedValue([{ id: 12 }]),
          },
        },
      ],
    }).compile();

    service = module.get<AssessmentsService>(AssessmentsService);
  });

  it('requires a duration for exams', async () => {
    await expect(
      service.create({ course_id: 7, kind: 'exam', title: 'Midterm' }, manager),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('hides correct options from students but not managers', async () => {
    const studentView = await service.findOne(5, student);
    const managerView = await service.findOne(5, manager);

    expect(studentView.questions[0].options[0]).not.toHaveProperty('isCorrect');
    expect(managerView.questions[0].options[0]).toHaveProperty(
      'isCorrect',
      true,
    );
  });

  it('includes the long-answer key only for managers', async () => {
    assessmentQuestionRepository.find.mockResolvedValue([longQuestion]);

    const studentView = await service.findOne(5, student);
    const managerView = await service.findOne(5, manager);

    expect(studentView.questions[0]).not.toHaveProperty('expectedAnswer');
    expect(managerView.questions[0]).toHaveProperty(
      'expectedAnswer',
      'Show each step.',
    );
  });

  it('shows the formula note to students without revealing the answer key', async () => {
    const studentView = await service.findOne(5, student);
    expect(studentView.questions[0]).toMatchObject({
      formulaNote: '2 + 2 = 4',
    });
    expect(studentView.questions[0]).not.toHaveProperty('expectedAnswer');
  });

  it('hides unpublished assessments from students', async () => {
    assessmentRepository.findOne.mockResolvedValueOnce({
      ...assessment,
      is_published: false,
    });

    await expect(service.findOne(5, student)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('hides a published assessment until it is assigned to a student course', async () => {
    assignmentRepository.find.mockResolvedValueOnce([]);

    await expect(service.findOne(5, student)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('publishes assignments and records when they went live', async () => {
    const created = await service.create(
      {
        course_id: 7,
        kind: 'assignment',
        title: 'Homework 1',
        is_published: true,
      },
      manager,
    );

    expect(created.is_published).toBe(true);
    expect(created.published_at).toBeInstanceOf(Date);
  });

  it('updates publishedAt only when the publish state changes', async () => {
    assessmentRepository.findOne.mockResolvedValueOnce({
      ...assignment,
      is_published: false,
      published_at: null,
    });
    const published = await service.update(6, { is_published: true }, manager);
    expect(published.is_published).toBe(true);
    expect(published.published_at).toBeInstanceOf(Date);

    assessmentRepository.findOne.mockResolvedValueOnce({ ...published });
    const edited = await service.update(6, { title: 'Homework 2' }, manager);
    expect(edited.published_at).toEqual(published.published_at);

    assessmentRepository.findOne.mockResolvedValueOnce({ ...edited });
    const unpublished = await service.update(
      6,
      { is_published: false },
      manager,
    );
    expect(unpublished.is_published).toBe(false);
    expect(unpublished.published_at).toBeNull();
  });

  it('shows a published assignment to every enrolled student in its course', async () => {
    assessmentRepository.findOne.mockResolvedValue({ ...assignment });
    enrollmentRepository.findOne.mockImplementation(
      async ({ where }: { where: { student_id: number } }) =>
        where.student_id === 12
          ? { id: 1, course_id: 7, student_id: 12 }
          : null,
    );

    await expect(service.findOne(6, student)).resolves.toMatchObject({
      id: 6,
      kind: 'assignment',
      isPublished: true,
      publishedAt: assignment.published_at,
    });
    await expect(service.findOne(6, otherStudent)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('shows a published assignment in an all-classes course to any student', async () => {
    assessmentRepository.findOne.mockResolvedValue({ ...assignment });
    enrollmentRepository.findOne.mockResolvedValue(null);
    courseRepository.findOne.mockResolvedValue({
      id: 7,
      class_id: null,
      status: 'published',
    });
    studentAssignmentRepository.find.mockResolvedValueOnce([]);

    await expect(service.findOne(6, otherStudent)).resolves.toMatchObject({
      id: 6,
      kind: 'assignment',
    });
  });

  it('hides an unpublished assignment from students', async () => {
    assessmentRepository.findOne.mockResolvedValueOnce({
      ...assignment,
      is_published: false,
    });

    await expect(service.findOne(6, student)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('opens assignment windows from the publish time', async () => {
    const publishedAt = new Date(Date.now() - 60 * 60_000);
    assessmentRepository.findOne.mockResolvedValue({
      ...assignment,
      open_days: 2,
      published_at: publishedAt,
    });

    const result = await service.startAttempt(6, student);

    expect(new Date(result.expiresAt).getTime()).toBe(
      publishedAt.getTime() + 2 * 86_400_000,
    );
  });

  it('assigns an assignment to students and ignores course ids', async () => {
    assessmentRepository.findOne.mockResolvedValue({ ...assignment });
    studentAssignmentRepository.find.mockResolvedValue([
      { assessment_id: 6, student_id: 12 },
    ]);

    await expect(
      service.setAssignments(
        6,
        { course_ids: [7], student_ids: [12] },
        manager,
      ),
    ).resolves.toMatchObject({ assessmentId: 6, studentIds: [12] });
    expect(assignmentRepository.save).not.toHaveBeenCalled();
  });

  it('lists published assignments for enrolled students', async () => {
    assessmentRepository.find
      .mockResolvedValueOnce([
        { id: 6, kind: 'assignment' },
        { id: 7, kind: 'quiz' },
      ])
      .mockResolvedValueOnce([{ ...assignment }]);
    assignmentRepository.find.mockResolvedValue([]);

    await expect(service.list(7, student)).resolves.toMatchObject([
      { id: 6, kind: 'assignment' },
    ]);
  });

  it('lets teachers author and assign assessments', async () => {
    const teacher = { id: 3, role_id: 2 } as UserEntity;

    await expect(
      service.create(
        { course_id: 7, kind: 'quiz', title: 'Teacher quiz' },
        teacher,
      ),
    ).resolves.toMatchObject({ title: 'Teacher quiz' });
    await expect(
      service.setAssignments(5, { course_ids: [7] }, teacher),
    ).resolves.toMatchObject({ courseIds: [7] });
  });

  it('uses explicit end dates over open_days and caps by duration', async () => {
    const endsAt = new Date(Date.now() + 10 * 60_000);
    assessmentRepository.findOne.mockResolvedValue({
      ...assessment,
      ends_at: endsAt,
      open_days: 5,
    });

    const result = await service.startAttempt(5, student);

    expect(new Date(result.expiresAt).getTime()).toBe(endsAt.getTime());
  });

  it('opens an assessment for the configured days from assignment', async () => {
    const assignedAt = new Date(Date.now() - 60 * 60_000);
    assessmentRepository.findOne.mockResolvedValue({
      ...assessment,
      open_days: 2,
      ends_at: null,
      duration_minutes: null,
    });
    assignmentRepository.find.mockResolvedValue([
      { assessment_id: 5, course_id: 7, assigned_at: assignedAt },
    ]);

    const result = await service.startAttempt(5, student);

    expect(new Date(result.expiresAt).getTime()).toBe(
      assignedAt.getTime() + 2 * 86_400_000,
    );
  });

  it('closes an assessment after its open-days window', async () => {
    assessmentRepository.findOne.mockResolvedValue({
      ...assessment,
      open_days: 1,
      ends_at: null,
    });
    assignmentRepository.find.mockResolvedValue([
      {
        assessment_id: 5,
        course_id: 7,
        assigned_at: new Date(Date.now() - 2 * 86_400_000),
      },
    ]);

    await expect(service.startAttempt(5, student)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects answers whose option is not in the assessment', async () => {
    await expect(
      service.saveAnswers(
        99,
        { answers: [{ question_id: 3, option_id: 999 }] },
        student,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('saves checkbox ids and long text in their own answer fields', async () => {
    assessmentQuestionRepository.find.mockResolvedValue([
      multipleQuestion,
      longQuestion,
    ]);

    const result = await service.saveAnswers(
      99,
      {
        answers: [
          { question_id: 4, option_ids: [23, 21] },
          { question_id: 6, answer_text: 'First subtract four.' },
        ],
      },
      student,
    );

    expect(result.saved).toBe(2);
    expect(answerRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          question_id: 4,
          selected_option_id: null,
          selected_option_ids: [21, 23],
        }),
        expect.objectContaining({
          question_id: 6,
          answer_text: 'First subtract four.',
          graded: false,
        }),
      ]),
    );
  });

  it('rejects a long-text answer on a choice question', async () => {
    await expect(
      service.saveAnswers(
        99,
        { answers: [{ question_id: 3, answer_text: 'Wrong shape' }] },
        student,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('grades saved answers on submit using the stored answer key', async () => {
    answerRepository.find.mockResolvedValue([
      {
        id: 1,
        attempt_id: 99,
        question_id: 3,
        selected_option_id: 11,
        points_earned: 0,
      },
    ]);

    const result = await service.submitAttempt(99, student);

    // Auto-graded attempts are released to the student immediately when the
    // teacher allows scores to be shown.
    expect(result).toMatchObject({
      status: 'graded',
      score: 2,
      maxScore: 2,
      percentage: 100,
      passed: true,
      pendingGrading: false,
      showScore: true,
    });
    expect(result.questions[0]).toMatchObject({
      points: 2,
      pointsEarned: 2,
    });
    expect(attemptRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({ score: 2, max_score: 2, passed: true }),
    );
    expect(answerRepository.save).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ points_earned: 2, graded: true }),
      ]),
    );
  });

  it('grades a multi-select answer only when the whole set matches', async () => {
    assessmentQuestionRepository.find.mockResolvedValue([multipleQuestion]);

    answerRepository.find.mockResolvedValue([
      {
        id: 2,
        attempt_id: 99,
        question_id: 4,
        selected_option_ids: [21, 23],
        points_earned: 0,
      },
    ]);
    await expect(service.submitAttempt(99, student)).resolves.toMatchObject({
      status: 'graded',
      score: 3,
      maxScore: 3,
      passed: true,
    });
    expect(attemptRepository.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ score: 3, passed: true }),
    );

    answerRepository.find.mockResolvedValue([
      {
        id: 2,
        attempt_id: 99,
        question_id: 4,
        selected_option_ids: [21],
        points_earned: 0,
      },
    ]);
    await expect(service.submitAttempt(99, student)).resolves.toMatchObject({
      status: 'graded',
      score: 0,
      maxScore: 3,
      passed: false,
    });
    expect(attemptRepository.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ score: 0, passed: false }),
    );
  });

  it('keeps long answers pending until a manager grades them', async () => {
    assessmentQuestionRepository.find.mockResolvedValue([
      choiceQuestion,
      longQuestion,
    ]);
    const storedAnswers = [
      {
        id: 1,
        attempt_id: 99,
        question_id: 3,
        selected_option_id: 11,
        points_earned: 0,
        graded: false,
      },
      {
        id: 2,
        attempt_id: 99,
        question_id: 6,
        answer_text: 'Show the steps.',
        points_earned: 0,
        graded: false,
      },
    ];
    answerRepository.find.mockResolvedValue(storedAnswers);

    const submitted = await service.submitAttempt(99, student);
    expect(submitted).toMatchObject({
      status: 'submitted',
      score: null,
      maxScore: null,
      passed: false,
      pendingGrading: true,
    });
    expect(attemptRepository.save).toHaveBeenLastCalledWith(
      expect.objectContaining({ score: 2, max_score: 6 }),
    );

    const studentView = await service.getAttempt(99, student);
    expect(studentView.questions[1]).toMatchObject({
      answerText: 'Show the steps.',
      graded: false,
    });
    expect(studentView.questions[1]).not.toHaveProperty('expectedAnswer');

    attemptRepository.findOne.mockResolvedValue({
      ...newAttempt,
      status: 'submitted',
      score: 2,
      max_score: 6,
      submitted_at: new Date(),
    });
    const graded = await service.gradeAnswer(99, 6, { points: 3 }, manager);
    expect(graded).toMatchObject({
      status: 'graded',
      score: 5,
      maxScore: 6,
      passed: true,
      pendingGrading: false,
    });
    expect(graded.questions[1]).toMatchObject({
      pointsEarned: 3,
      graded: true,
      expectedAnswer: 'Show each step.',
    });
  });

  it('hides scores from students when the teacher turns show_score off', async () => {
    assessmentRepository.findOne.mockResolvedValue({
      ...assessment,
      show_score: false,
    });
    assessmentQuestionRepository.find.mockResolvedValue([choiceQuestion]);
    attemptRepository.findOne.mockResolvedValue({
      ...newAttempt,
      status: 'graded',
      score: 2,
      max_score: 2,
      passed: true,
    });
    answerRepository.find.mockResolvedValue([
      {
        id: 1,
        attempt_id: 99,
        question_id: 3,
        selected_option_id: 11,
        points_earned: 2,
        graded: true,
      },
    ]);

    const studentView = await service.getAttempt(99, student);
    expect(studentView).toMatchObject({
      showScore: false,
      score: null,
      maxScore: null,
      percentage: null,
      passed: false,
    });
    expect(studentView.questions[0]).toMatchObject({
      points: null,
      pointsEarned: null,
    });

    const managerView = await service.getAttempt(99, manager);
    expect(managerView).toMatchObject({
      showScore: false,
      score: 2,
      maxScore: 2,
      percentage: 100,
      passed: true,
    });
    expect(managerView.questions[0]).toMatchObject({
      points: 2,
      pointsEarned: 2,
    });
  });

  it('hides auto-graded submit scores when the teacher turns show_score off', async () => {
    assessmentRepository.findOne.mockResolvedValue({
      ...assessment,
      show_score: false,
    });
    assessmentQuestionRepository.find.mockResolvedValue([choiceQuestion]);
    answerRepository.find.mockResolvedValue([
      {
        id: 1,
        attempt_id: 99,
        question_id: 3,
        selected_option_id: 11,
        points_earned: 0,
      },
    ]);

    const result = await service.submitAttempt(99, student);

    expect(result).toMatchObject({
      status: 'graded',
      showScore: false,
      score: null,
      maxScore: null,
      percentage: null,
      passed: false,
    });
    expect(result.questions[0]).toMatchObject({
      points: null,
      pointsEarned: null,
    });
  });

  it('shows graded auto-graded scores to students in the attempt list', async () => {
    assessmentQuestionRepository.find.mockResolvedValue([choiceQuestion]);
    attemptRepository.find.mockResolvedValue([
      {
        ...newAttempt,
        status: 'graded',
        score: 2,
        max_score: 2,
        passed: true,
      },
    ]);

    const studentRows = await service.listAttempts(5, student);
    expect(studentRows[0]).toMatchObject({
      showScore: true,
      score: 2,
      max_score: 2,
      passed: true,
    });
  });

  it('reveals a completed auto-graded attempt that is still stored as submitted', async () => {
    assessmentQuestionRepository.find.mockResolvedValue([choiceQuestion]);
    attemptRepository.findOne.mockResolvedValue({
      ...newAttempt,
      status: 'submitted',
      score: 2,
      max_score: 2,
      passed: true,
      submitted_at: new Date(),
    });
    answerRepository.find.mockResolvedValue([
      {
        id: 1,
        attempt_id: 99,
        question_id: 3,
        selected_option_id: 11,
        points_earned: 2,
        graded: true,
      },
    ]);

    const studentView = await service.getAttempt(99, student);

    expect(studentView).toMatchObject({
      status: 'submitted',
      showScore: true,
      score: 2,
      maxScore: 2,
      percentage: 100,
      passed: true,
      pendingGrading: false,
      pendingReview: false,
    });
    expect(studentView.questions[0]).toMatchObject({
      points: 2,
      pointsEarned: 2,
    });
  });

  it('lets students view scores after the assessment end date', async () => {
    assessmentRepository.findOne.mockResolvedValue({
      ...assessment,
      ends_at: new Date('2020-01-01T00:00:00.000Z'),
    });
    assessmentQuestionRepository.find.mockResolvedValue([choiceQuestion]);
    attemptRepository.find.mockResolvedValue([
      {
        ...newAttempt,
        status: 'graded',
        score: 2,
        max_score: 2,
        passed: true,
      },
    ]);

    const studentRows = await service.listAttempts(5, student);

    expect(studentRows[0]).toMatchObject({
      score: 2,
      max_score: 2,
      passed: true,
    });
  });

  it('hides attempt-list scores from students when show_score is off', async () => {
    assessmentRepository.findOne.mockResolvedValue({
      ...assessment,
      show_score: false,
    });
    attemptRepository.find.mockResolvedValue([
      {
        ...newAttempt,
        status: 'graded',
        score: 2,
        max_score: 2,
        passed: true,
      },
    ]);

    const studentRows = await service.listAttempts(5, student);
    expect(studentRows[0]).toMatchObject({
      showScore: false,
      score: null,
      max_score: null,
      passed: false,
    });

    const managerRows = await service.listAttempts(5, manager);
    expect(managerRows[0]).toMatchObject({
      score: 2,
      max_score: 2,
      passed: true,
    });
  });

  it('rejects invalid manual grading requests', async () => {
    attemptRepository.findOne.mockResolvedValue({
      ...newAttempt,
      status: 'submitted',
    });
    assessmentQuestionRepository.find.mockResolvedValue([
      choiceQuestion,
      longQuestion,
    ]);
    answerRepository.find.mockResolvedValue([
      {
        id: 2,
        attempt_id: 99,
        question_id: 6,
        answer_text: 'Answer',
        graded: false,
      },
    ]);

    await expect(
      service.gradeAnswer(99, 6, { points: 2 }, student),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.gradeAnswer(99, 6, { points: 5 }, manager),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.gradeAnswer(99, 6, { points: -1 }, manager),
    ).rejects.toBeInstanceOf(BadRequestException);
    // Choice answers accept a deduction, but never beyond the question value.
    await expect(
      service.gradeAnswer(99, 3, { points: 3 }, manager),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.gradeAnswer(99, 3, { points: -3 }, manager),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('lets a manager deduct points from a wrong choice answer with a zero floor', async () => {
    assessmentQuestionRepository.find.mockResolvedValue([
      choiceQuestion,
      multipleQuestion,
    ]);
    attemptRepository.findOne.mockResolvedValue({
      ...newAttempt,
      status: 'graded',
      score: 0,
      max_score: 5,
      submitted_at: new Date(),
    });
    answerRepository.find.mockResolvedValue([
      {
        id: 1,
        attempt_id: 99,
        question_id: 3,
        selected_option_id: 12,
        points_earned: 0,
        graded: true,
      },
      {
        id: 2,
        attempt_id: 99,
        question_id: 4,
        selected_option_ids: [21],
        points_earned: 0,
        graded: true,
      },
    ]);

    const deducted = await service.gradeAnswer(99, 3, { points: -2 }, manager);
    expect(answerRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        question_id: 3,
        points_earned: -2,
        graded: true,
      }),
    );
    // The total is clamped at zero even though the answer lost two points.
    expect(deducted).toMatchObject({
      status: 'graded',
      score: 0,
      maxScore: 5,
      passed: false,
    });
    expect(deducted.questions[0]).toMatchObject({
      points: 2,
      pointsEarned: -2,
    });
  });

  it('does not re-grade an already graded attempt', async () => {
    attemptRepository.findOne.mockResolvedValue({
      ...newAttempt,
      status: 'graded',
      score: 0,
      max_score: 2,
      submitted_at: new Date(),
    });

    const result = await service.submitAttempt(99, student);

    expect(result.score).toBe(0);
    expect(answerRepository.save).not.toHaveBeenCalled();
  });

  it('prevents a student from editing another student attempt', async () => {
    attemptRepository.findOne.mockResolvedValue({
      ...newAttempt,
      student_id: 13,
    });

    await expect(
      service.saveAnswers(
        99,
        { answers: [{ question_id: 3, option_id: 11 }] },
        student,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);

    await expect(service.getAttempt(99, otherStudent)).resolves.toBeDefined();
  });
});
