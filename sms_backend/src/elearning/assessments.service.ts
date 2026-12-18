import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, In, IsNull, Repository } from 'typeorm';

import { ASSESSMENT_MANAGER_ROLES } from '../auth/decorators/roles.decorator';
import { RoleId, UserEntity } from '../users/entities/user.entity';

import {
  assertAssessmentManager,
  resolveElearningStudentId,
} from './elearning-access';
import { AssignAssessmentDto } from './dto/assign-assessment.dto';
import { AttachQuestionsDto } from './dto/attach-questions.dto';
import { CreateAssessmentDto } from './dto/create-assessment.dto';
import { GradeAnswerDto } from './dto/grade-answer.dto';
import { SaveAnswersDto } from './dto/save-answers.dto';
import { UpdateAssessmentDto } from './dto/update-assessment.dto';
import { Assessment } from './entities/assessment.entity';
import { AssessmentAssignment } from './entities/assessment-assignment.entity';
import { AssessmentStudentAssignment } from './entities/assessment-student-assignment.entity';
import { AssessmentQuestion } from './entities/assessment-question.entity';
import { AssessmentAttempt } from './entities/assessment-attempt.entity';
import { AttemptAnswer } from './entities/attempt-answer.entity';
import { Course } from './entities/course.entity';
import { Enrollment } from './entities/enrollment.entity';
import { Question } from './entities/question.entity';
import { Student } from '../students/entities/student.entity';

@Injectable()
export class AssessmentsService {
  constructor(
    @InjectRepository(Assessment)
    private readonly assessmentRepository: Repository<Assessment>,
    @InjectRepository(AssessmentAssignment)
    private readonly assignmentRepository: Repository<AssessmentAssignment>,
    @InjectRepository(AssessmentStudentAssignment)
    private readonly studentAssignmentRepository: Repository<AssessmentStudentAssignment>,
    @InjectRepository(AssessmentQuestion)
    private readonly assessmentQuestionRepository: Repository<AssessmentQuestion>,
    @InjectRepository(AssessmentAttempt)
    private readonly attemptRepository: Repository<AssessmentAttempt>,
    @InjectRepository(AttemptAnswer)
    private readonly answerRepository: Repository<AttemptAnswer>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(Student)
    private readonly studentRepository: Repository<Student>,
  ) {}

  private questionType(row: AssessmentQuestion): string {
    return row.question?.type ?? 'single_choice';
  }

  private normalizeIds(value: unknown): number[] {
    if (!Array.isArray(value)) return [];

    return value
      .map(Number)
      .filter((id) => Number.isInteger(id) && id > 0)
      .sort((a, b) => a - b);
  }

  private sameIds(a: number[], b: number[]): boolean {
    return a.length === b.length && a.every((id, index) => id === b[index]);
  }

  private shuffleIds(ids: number[]): number[] {
    const shuffled = [...ids];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  private async findAssessmentOrFail(id: number): Promise<Assessment> {
    const assessment = await this.assessmentRepository.findOne({
      where: { id },
    });

    if (!assessment) {
      throw new NotFoundException(`Assessment ${id} was not found`);
    }

    return assessment;
  }

  private async assertCourseExists(courseId: number): Promise<void> {
    const course = await this.courseRepository.findOne({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException(`Course ${courseId} was not found`);
    }
  }

  private async findStudentClassId(studentId: number): Promise<number | null> {
    const student = await this.studentRepository.findOne({
      where: { id: studentId },
      select: { id: true, class_id: true },
    });

    return student?.class_id ?? null;
  }

  /**
   * Students can reach a published course when they are enrolled in it, when
   * it is assigned to their class, or when it is open to all classes
   * (`class_id = null`), mirroring course visibility in My Learning.
   */
  private async assertCourseAccess(
    courseId: number,
    studentId: number,
  ): Promise<void> {
    const course = await this.courseRepository.findOne({
      where: { id: courseId },
      select: { id: true, class_id: true, status: true },
    });

    if (!course) {
      throw new NotFoundException(`Course ${courseId} was not found`);
    }

    const enrollment = await this.enrollmentRepository.findOne({
      where: { course_id: courseId, student_id: studentId },
      select: { id: true },
    });
    if (enrollment) return;

    if (course.status === 'published') {
      if (course.class_id === null || course.class_id === undefined) return;

      const studentClassId = await this.findStudentClassId(studentId);
      if (
        studentClassId !== null &&
        Number(studentClassId) === Number(course.class_id)
      ) {
        return;
      }
    }

    throw new ForbiddenException('You are not enrolled in this course');
  }

  private async assignmentCourseIds(assessmentId: number): Promise<number[]> {
    const rows = await this.assignmentRepository.find({
      where: { assessment_id: assessmentId },
      select: { course_id: true },
      order: { course_id: 'ASC' },
    });

    return rows.map((row) => row.course_id);
  }

  private async assignmentCourseIdsForCourse(
    courseId: number,
  ): Promise<Set<number>> {
    const rows = await this.assignmentRepository.find({
      where: { course_id: courseId },
      select: { assessment_id: true },
    });

    return new Set(rows.map((row) => row.assessment_id));
  }

  private async assignmentStudentIds(assessmentId: number): Promise<number[]> {
    const rows = await this.studentAssignmentRepository.find({
      where: { assessment_id: assessmentId },
      select: { student_id: true },
      order: { student_id: 'ASC' },
    });
    return rows.map((row) => row.student_id);
  }

  private isAssignment(assessment: { kind: string }): boolean {
    return assessment.kind === 'assignment';
  }

  /**
   * A published quiz/exam is still invisible until it is assigned to a course
   * the student is enrolled in. A published assignment is visible to every
   * student enrolled in its own course, unless it has explicit student
   * assignments (then only those students can see it).
   */
  private async assertAssignedAccess(
    assessment: Assessment,
    studentId: number,
  ) {
    if (this.isAssignment(assessment)) {
      const assignedStudentIds = await this.assignmentStudentIds(assessment.id);
      if (assignedStudentIds.length > 0) {
        if (!assignedStudentIds.includes(studentId)) {
          throw new NotFoundException(`Assessment ${assessment.id} was not found`);
        }
        // Still ensure the student belongs to the course context.
        await this.assertCourseAccess(assessment.course_id, studentId);
        return;
      }
      await this.assertCourseAccess(assessment.course_id, studentId);
      return;
    }

    const courseIds = await this.assignmentCourseIds(assessment.id);
    if (courseIds.length === 0) {
      throw new NotFoundException(`Assessment ${assessment.id} was not found`);
    }

    const accessibleIds = new Set(await this.accessibleCourseIds(studentId));
    if (!courseIds.some((id) => accessibleIds.has(id))) {
      throw new ForbiddenException(
        'You are not enrolled in a course this assessment was assigned to',
      );
    }
  }

  /**
   * Course ids the student can learn in: explicitly enrolled courses, published
   * courses assigned to the student's class, and published courses open to all
   * classes.
   */
  private async accessibleCourseIds(studentId: number): Promise<number[]> {
    const [rows, studentClassId, openCourses] = await Promise.all([
      this.enrollmentRepository.find({
        where: { student_id: studentId },
        select: { course_id: true },
      }),
      this.findStudentClassId(studentId),
      this.courseRepository.find({
        where: { class_id: IsNull(), status: 'published' },
        select: { id: true },
      }),
    ]);

    const ids = new Set(rows.map((row) => row.course_id));

    for (const course of openCourses) ids.add(course.id);

    if (studentClassId !== null) {
      const classCourses = await this.courseRepository.find({
        where: { class_id: studentClassId, status: 'published' },
        select: { id: true },
      });
      for (const course of classCourses) ids.add(course.id);
    }

    return [...ids];
  }

  /**
   * With `open_days`, the window starts when the teacher publishes an
   * assignment, or when a quiz/exam is assigned to one of the student's
   * courses. Multiple course assignments are saved together, so the earliest
   * one is the first time that student received the quiz/exam.
   */
  private async openDaysEnd(
    assessment: Assessment,
    studentId: number,
  ): Promise<Date | null> {
    if (!assessment.open_days) return null;

    if (this.isAssignment(assessment)) {
      const studentAssignment = await this.studentAssignmentRepository.findOne({
        where: { assessment_id: assessment.id, student_id: studentId },
        select: { id: true, assigned_at: true },
      });
      const startsAt =
        studentAssignment?.assigned_at ??
        assessment.published_at ??
        assessment.starts_at;
      if (!startsAt) return null;
      return new Date(
        new Date(startsAt).getTime() + assessment.open_days * 86_400_000,
      );
    }

    const courseIds = await this.accessibleCourseIds(studentId);
    if (courseIds.length === 0) return null;

    const assignments = await this.assignmentRepository.find({
      where: {
        assessment_id: assessment.id,
        course_id: In(courseIds),
      },
      select: { assigned_at: true },
      order: { assigned_at: 'ASC' },
    });
    if (assignments.length === 0) return null;

    const assignedAt = new Date(assignments[0].assigned_at).getTime();
    return new Date(assignedAt + assessment.open_days * 86_400_000);
  }

  /**
   * Effective student window. Exact start/end dates always win; `open_days`
   * is a fallback that ends the window N days after release.
   */
  private async studentWindow(assessment: Assessment, studentId: number) {
    const derivedEnd = await this.openDaysEnd(assessment, studentId);

    return {
      startsAt: assessment.starts_at ? new Date(assessment.starts_at) : null,
      endsAt: assessment.ends_at ? new Date(assessment.ends_at) : derivedEnd,
      openDays: assessment.open_days ?? null,
    };
  }

  /** Managers see everything; students only published, visible assessments. */
  private async assertReadAccess(assessment: Assessment, user: UserEntity) {
    if (ASSESSMENT_MANAGER_ROLES.includes(user.role_id)) {
      return;
    }

    const studentId = resolveElearningStudentId(user);

    if (!assessment.is_published) {
      throw new NotFoundException(`Assessment ${assessment.id} was not found`);
    }

    await this.assertAssignedAccess(assessment, studentId);
  }

  private assertRules(assessment: {
    kind: string;
    duration_minutes: number | null;
    starts_at: Date | string | null;
    ends_at: Date | string | null;
  }): void {
    if (assessment.kind === 'exam' && !assessment.duration_minutes) {
      throw new BadRequestException('duration_minutes is required for exams');
    }

    if (
      assessment.starts_at &&
      assessment.ends_at &&
      new Date(assessment.ends_at) <= new Date(assessment.starts_at)
    ) {
      throw new BadRequestException('ends_at must be after starts_at');
    }
  }

  private async loadQuestions(
    assessmentId: number,
  ): Promise<AssessmentQuestion[]> {
    const rows = await this.assessmentQuestionRepository.find({
      where: { assessment_id: assessmentId },
      relations: { question: { options: true } },
      order: { sort_order: 'ASC', id: 'ASC' },
    });

    return rows.map((row) => ({
      ...row,
      question: {
        ...row.question,
        options: [...(row.question.options ?? [])].sort(
          (a, b) => a.sort_order - b.sort_order || a.id - b.id,
        ),
      },
    }));
  }

  private async assessmentView(
    assessment: Assessment,
    includeAnswers: boolean,
  ) {
    const rows = await this.loadQuestions(assessment.id);
    // Managers see every point value; students see none when the teacher
    // turns score visibility off.
    const showScore = includeAnswers || (assessment.show_score ?? true);

    return {
      id: assessment.id,
      courseId: assessment.course_id,
      kind: assessment.kind,
      title: assessment.title,
      description: assessment.description,
      examDate: assessment.exam_date ?? null,
      startsAt: assessment.starts_at,
      endsAt: assessment.ends_at,
      openDays: assessment.open_days ?? null,
      durationMinutes: assessment.duration_minutes,
      passingScore: assessment.passing_score,
      maxAttempts: assessment.max_attempts,
      isPublished: assessment.is_published,
      randomizeQuestions: assessment.randomize_questions ?? false,
      showScore: assessment.show_score ?? true,
      publishedAt: assessment.published_at ?? null,
      attachmentUrl: assessment.attachment_url ?? null,
      attachmentName: assessment.attachment_name ?? null,
      assignedCourseIds: await this.assignmentCourseIds(assessment.id),
      assignedStudentIds: await this.assignmentStudentIds(assessment.id),
      totalPoints: showScore
        ? rows.reduce((sum, row) => sum + row.points, 0)
        : null,
      questions: rows.map((row) => {
        const type = this.questionType(row);
        const correctOptions = row.question.options.filter(
          (option) => option.is_correct,
        );

        return {
          questionId: row.question_id,
          type,
          prompt: row.question.prompt,
          points: showScore ? row.points : null,
          sortOrder: row.sort_order,
          formulaNote: row.question.formula_note ?? null,
          options: row.question.options.map((option) => ({
            id: option.id,
            label: option.label,
            ...(includeAnswers ? { isCorrect: option.is_correct } : {}),
          })),
          ...(includeAnswers && type === 'long_answer'
            ? { expectedAnswer: row.question.expected_answer ?? null }
            : {}),
          ...(includeAnswers && type === 'multiple_choice'
            ? { correctOptionIds: correctOptions.map((option) => option.id) }
            : {}),
        };
      }),
    };
  }

  async list(
    courseId: number,
    user: UserEntity,
  ): Promise<
    Array<
      Assessment & {
        assignedCourseIds: number[];
        windowEnd: Date | null;
      }
    >
  > {
    await this.assertCourseExists(courseId);

    const isStudent = user.role_id === RoleId.STUDENT;
    const studentId = isStudent ? resolveElearningStudentId(user) : null;
    const where: FindOptionsWhere<Assessment> = { course_id: courseId };

    if (isStudent) {
      await this.assertCourseAccess(courseId, studentId!);

      // Quizzes/exams need publishing plus a course assignment. Assignments
      // are published to their own course; when explicit student assignments
      // exist, only those students see the assignment.
      const publishedInCourse = await this.assessmentRepository.find({
        where: { course_id: courseId, is_published: true },
        select: { id: true, kind: true },
      });
      const assignedIds = await this.assignmentCourseIdsForCourse(courseId);
      const assignmentKindIds = publishedInCourse
        .filter((row) => row.kind === 'assignment')
        .map((row) => row.id);
      const studentAssignedRows =
        assignmentKindIds.length > 0
          ? await this.studentAssignmentRepository.find({
              where: {
                assessment_id: In(assignmentKindIds),
                student_id: studentId!,
              },
              select: { assessment_id: true },
            })
          : [];
      const studentAssignedSet = new Set(
        studentAssignedRows.map((row) => row.assessment_id),
      );
      // For assignments that have any student assignments, require membership.
      const assignmentIdsWithAnyStudent =
        assignmentKindIds.length > 0
          ? await this.studentAssignmentRepository
              .createQueryBuilder('sa')
              .select('sa.assessment_id', 'assessment_id')
              .where('sa.assessment_id IN (:...ids)', { ids: assignmentKindIds })
              .groupBy('sa.assessment_id')
              .getRawMany<{ assessment_id: number }>()
          : [];
      const hasStudentAssignments = new Set(
        assignmentIdsWithAnyStudent.map((row) => Number(row.assessment_id)),
      );

      const visibleIds = publishedInCourse
        .filter((row) => {
          if (row.kind !== 'assignment') return assignedIds.has(row.id);
          if (hasStudentAssignments.has(row.id)) return studentAssignedSet.has(row.id);
          return true;
        })
        .map((row) => row.id);

      if (visibleIds.length === 0) return [];
      where.id = In(visibleIds);
    }

    const rows = await this.assessmentRepository.find({
      where,
      order: { id: 'DESC' },
    });

    const assignments = rows.length
      ? await this.assignmentRepository.find({
          where: { assessment_id: In(rows.map((row) => row.id)) },
          select: { assessment_id: true, course_id: true },
          order: { course_id: 'ASC' },
        })
      : [];

    const byAssessment = new Map<number, number[]>();
    for (const row of assignments) {
      const list = byAssessment.get(row.assessment_id) ?? [];
      list.push(row.course_id);
      byAssessment.set(row.assessment_id, list);
    }

    const studentAssignments = rows.length
      ? await this.studentAssignmentRepository.find({
          where: { assessment_id: In(rows.map((row) => row.id)) },
          select: { assessment_id: true, student_id: true },
          order: { student_id: 'ASC' },
        })
      : [];
    const studentsByAssessment = new Map<number, number[]>();
    for (const row of studentAssignments) {
      const list = studentsByAssessment.get(row.assessment_id) ?? [];
      list.push(row.student_id);
      studentsByAssessment.set(row.assessment_id, list);
    }

    return Promise.all(
      rows.map(async (row) => ({
        ...row,
        assignedCourseIds: byAssessment.get(row.id) ?? [],
        assignedStudentIds: studentsByAssessment.get(row.id) ?? [],
        windowEnd: isStudent
          ? (await this.studentWindow(row, studentId!)).endsAt
          : null,
      })),
    );
  }

  async findOne(id: number, user: UserEntity) {
    const assessment = await this.findAssessmentOrFail(id);
    await this.assertReadAccess(assessment, user);

    const manager = ASSESSMENT_MANAGER_ROLES.includes(user.role_id);
    return this.assessmentView(assessment, manager);
  }

  async create(dto: CreateAssessmentDto, user: UserEntity) {
    assertAssessmentManager(user);
    await this.assertCourseExists(dto.course_id);
    this.assertRules({
      kind: dto.kind,
      duration_minutes: dto.duration_minutes ?? null,
      starts_at: dto.starts_at ?? null,
      ends_at: dto.ends_at ?? null,
    });

    const assessment = this.assessmentRepository.create({
      course_id: dto.course_id,
      kind: dto.kind,
      title: dto.title,
      description: dto.description ?? null,
      exam_date: dto.exam_date ?? null,
      starts_at: dto.starts_at ? new Date(dto.starts_at) : null,
      ends_at: dto.ends_at ? new Date(dto.ends_at) : null,
      open_days: dto.open_days ?? null,
      duration_minutes: dto.duration_minutes ?? null,
      passing_score: dto.passing_score ?? null,
      max_attempts: dto.max_attempts ?? null,
      is_published: dto.is_published ?? false,
      randomize_questions: dto.randomize_questions ?? false,
      show_score: dto.show_score ?? true,
      published_at: dto.is_published ? new Date() : null,
      attachment_url: dto.attachment_url ?? null,
      attachment_name: dto.attachment_name ?? null,
    });

    return this.assessmentRepository.save(assessment);
  }

  async update(id: number, dto: UpdateAssessmentDto, user: UserEntity) {
    assertAssessmentManager(user);
    const assessment = await this.findAssessmentOrFail(id);

    if (dto.course_id !== undefined) {
      await this.assertCourseExists(dto.course_id);
      assessment.course_id = dto.course_id;
    }
    if (dto.kind !== undefined) assessment.kind = dto.kind;
    if (dto.title !== undefined) assessment.title = dto.title;
    if (dto.description !== undefined) assessment.description = dto.description;
    if (dto.exam_date !== undefined) {
      assessment.exam_date = dto.exam_date ?? null;
    }
    if (dto.starts_at !== undefined) {
      assessment.starts_at = dto.starts_at ? new Date(dto.starts_at) : null;
    }
    if (dto.ends_at !== undefined) {
      assessment.ends_at = dto.ends_at ? new Date(dto.ends_at) : null;
    }
    if (dto.open_days !== undefined) {
      assessment.open_days = dto.open_days ?? null;
    }
    if (dto.duration_minutes !== undefined) {
      assessment.duration_minutes = dto.duration_minutes;
    }
    if (dto.passing_score !== undefined) {
      assessment.passing_score = dto.passing_score;
    }
    if (dto.max_attempts !== undefined) {
      assessment.max_attempts = dto.max_attempts;
    }
    if (
      dto.is_published !== undefined &&
      dto.is_published !== assessment.is_published
    ) {
      assessment.is_published = dto.is_published;
      assessment.published_at = dto.is_published ? new Date() : null;
    }
    if (dto.randomize_questions !== undefined) {
      assessment.randomize_questions = dto.randomize_questions;
    }
    if (dto.show_score !== undefined) {
      assessment.show_score = dto.show_score;
    }
    if (dto.attachment_url !== undefined) {
      assessment.attachment_url = dto.attachment_url ?? null;
    }
    if (dto.attachment_name !== undefined) {
      assessment.attachment_name = dto.attachment_name ?? null;
    }

    this.assertRules(assessment);
    return this.assessmentRepository.save(assessment);
  }

  async remove(id: number, user: UserEntity) {
    assertAssessmentManager(user);
    const assessment = await this.findAssessmentOrFail(id);

    const attempts = await this.attemptRepository.find({
      where: { assessment_id: id },
      select: { id: true },
    });
    const attemptIds = attempts.map((attempt) => attempt.id);

    if (attemptIds.length > 0) {
      await this.answerRepository.delete({ attempt_id: In(attemptIds) });
      await this.attemptRepository.delete({ assessment_id: id });
    }

    await this.assignmentRepository.delete({ assessment_id: id });
    await this.assessmentQuestionRepository.delete({ assessment_id: id });
    await this.assessmentRepository.remove(assessment);

    return { deleted: true, id };
  }

  async listAssignments(id: number, user: UserEntity) {
    assertAssessmentManager(user);
    await this.findAssessmentOrFail(id);

    return {
      assessmentId: id,
      courseIds: await this.assignmentCourseIds(id),
      studentIds: await this.assignmentStudentIds(id),
    };
  }

  /** Replace the courses/classes (quiz/exam) or students (assignment) that receive this assessment. */
  async setAssignments(id: number, dto: AssignAssessmentDto, user: UserEntity) {
    assertAssessmentManager(user);
    const assessment = await this.findAssessmentOrFail(id);

    if (this.isAssignment(assessment)) {
      const studentIds = Array.from(new Set(dto.student_ids ?? []));
      if (studentIds.length > 0) {
        const found = await this.studentRepository.find({
          where: { id: In(studentIds) },
          select: { id: true },
        });
        const foundIds = new Set(found.map((s) => s.id));
        const missing = studentIds.filter((sid) => !foundIds.has(sid));
        if (missing.length > 0) {
          throw new BadRequestException(`Student ids not found: ${missing.join(', ')}`);
        }
      }

      await this.studentAssignmentRepository.delete({ assessment_id: id });
      if (studentIds.length > 0) {
        const rows = studentIds.map((studentId) =>
          this.studentAssignmentRepository.create({
            assessment_id: id,
            student_id: studentId,
            assigned_by: user.id ?? null,
          }),
        );
        await this.studentAssignmentRepository.save(rows);
      }

      return this.listAssignments(id, user);
    }

    const courseIds = Array.from(new Set(dto.course_ids ?? []));
    for (const courseId of courseIds) {
      await this.assertCourseExists(courseId);
    }

    await this.assignmentRepository.delete({ assessment_id: id });

    if (courseIds.length > 0) {
      const rows = courseIds.map((courseId) =>
        this.assignmentRepository.create({
          assessment_id: id,
          course_id: courseId,
          assigned_by: user.id ?? null,
        }),
      );
      await this.assignmentRepository.save(rows);
    }

    return this.listAssignments(id, user);
  }

  async attachQuestions(id: number, dto: AttachQuestionsDto, user: UserEntity) {
    assertAssessmentManager(user);
    const assessment = await this.findAssessmentOrFail(id);
    const ids = Array.from(new Set(dto.question_ids));
    const questions = await this.questionRepository.find({
      where: {
        id: In(ids),
        course_id: assessment.course_id,
        is_active: true,
      },
    });
    const foundIds = new Set(questions.map((question) => question.id));
    const missing = ids.filter((questionId) => !foundIds.has(questionId));

    if (missing.length > 0) {
      throw new BadRequestException(
        `Question ids not found in this course: ${missing.join(', ')}`,
      );
    }

    const existing = await this.assessmentQuestionRepository.find({
      where: { assessment_id: id },
      select: { question_id: true },
    });
    const attachedIds = new Set(existing.map((row) => row.question_id));
    let sortOrder = existing.length;

    const additions = questions
      .filter((question) => !attachedIds.has(question.id))
      .map((question) =>
        this.assessmentQuestionRepository.create({
          assessment_id: id,
          question_id: question.id,
          points: question.points,
          sort_order: sortOrder++,
        }),
      );

    if (additions.length > 0) {
      await this.assessmentQuestionRepository.save(additions);
    }

    return this.assessmentView(await this.findAssessmentOrFail(id), true);
  }

  async detachQuestion(id: number, questionId: number, user: UserEntity) {
    assertAssessmentManager(user);
    await this.findAssessmentOrFail(id);

    const row = await this.assessmentQuestionRepository.findOne({
      where: { assessment_id: id, question_id: questionId },
    });

    if (!row) {
      throw new NotFoundException(
        `Question ${questionId} is not in assessment ${id}`,
      );
    }

    await this.assessmentQuestionRepository.remove(row);
    return this.assessmentView(await this.findAssessmentOrFail(id), true);
  }

  private computeDeadline(
    assessment: Assessment,
    now: Date,
    windowEnd?: Date | null,
  ): Date | null {
    let expiresAt =
      windowEnd ?? (assessment.ends_at ? new Date(assessment.ends_at) : null);

    if (assessment.duration_minutes) {
      const byDuration = new Date(
        now.getTime() + assessment.duration_minutes * 60_000,
      );
      expiresAt = expiresAt
        ? new Date(Math.min(expiresAt.getTime(), byDuration.getTime()))
        : byDuration;
    }

    return expiresAt;
  }

  async startAttempt(id: number, user: UserEntity) {
    const studentId = resolveElearningStudentId(user);
    const assessment = await this.findAssessmentOrFail(id);
    await this.assertReadAccess(assessment, user);

    const now = new Date();
    const window = await this.studentWindow(assessment, studentId);

    if (window.startsAt && now < window.startsAt) {
      throw new ForbiddenException('This assessment is not open yet');
    }
    if (window.endsAt && now > window.endsAt) {
      throw new ForbiddenException('This assessment has closed');
    }

    const previous = await this.attemptRepository.count({
      where: { assessment_id: id, student_id: studentId },
    });
    if (assessment.max_attempts && previous >= assessment.max_attempts) {
      throw new ForbiddenException('No attempts remaining');
    }

    const questionOrder = assessment.randomize_questions
      ? this.shuffleIds(
          (await this.loadQuestions(id)).map((row) => row.question_id),
        )
      : null;

    const attempt = this.attemptRepository.create({
      assessment_id: id,
      student_id: studentId,
      attempt_number: previous + 1,
      status: 'in_progress',
      started_at: now,
      expires_at: this.computeDeadline(assessment, now, window.endsAt),
      submitted_at: null,
      score: null,
      max_score: null,
      passed: false,
      question_order: questionOrder,
    });

    return this.attemptView(await this.attemptRepository.save(attempt), false);
  }

  private async findAttemptOrFail(id: number): Promise<AssessmentAttempt> {
    const attempt = await this.attemptRepository.findOne({ where: { id } });

    if (!attempt) {
      throw new NotFoundException(`Attempt ${id} was not found`);
    }

    return attempt;
  }

  private assertAttemptOwner(attempt: AssessmentAttempt, user: UserEntity) {
    const studentId = resolveElearningStudentId(user);

    if (attempt.student_id !== studentId) {
      throw new ForbiddenException('This attempt belongs to another student');
    }
  }

  private async attemptView(
    attempt: AssessmentAttempt,
    reveal: boolean,
    showExpected = false,
    isManager = false,
  ) {
    const assessment = await this.findAssessmentOrFail(attempt.assessment_id);
    // The teacher can hide the numeric score from students. Managers always
    // see it so they can grade and improve answers.
    const showScore = assessment.show_score ?? true;
    const scoreVisible = isManager || showScore;
    const loadedRows = await this.loadQuestions(attempt.assessment_id);
    const order = Array.isArray(attempt.question_order)
      ? attempt.question_order.map(Number)
      : [];
    const rows =
      order.length > 0
        ? [
            ...order
              .map((id) => loadedRows.find((row) => row.question_id === id))
              .filter((row): row is AssessmentQuestion => Boolean(row)),
            ...loadedRows.filter((row) => !order.includes(row.question_id)),
          ]
        : loadedRows;
    const answers = await this.answerRepository.find({
      where: { attempt_id: attempt.id },
    });
    const answerByQuestion = new Map(
      answers.map((answer) => [answer.question_id, answer]),
    );
    const pendingGrading = rows.some(
      (row) =>
        this.questionType(row) === 'long_answer' &&
        !answerByQuestion.get(row.question_id)?.graded,
    );
    const releasedToStudent = this.isAttemptReleased(attempt, rows, answers);
    // Reveal answer keys and points once the attempt is complete, even when an
    // older auto-graded attempt is still stored as `submitted`. Scores remain
    // hidden when the teacher turned `show_score` off.
    const revealResult = isManager ? reveal : reveal || releasedToStudent;

    return {
      id: attempt.id,
      assessmentId: attempt.assessment_id,
      assessmentTitle: assessment.title,
      kind: assessment.kind,
      status: attempt.status,
      attemptNumber: attempt.attempt_number,
      startedAt: attempt.started_at,
      expiresAt: attempt.expires_at,
      submittedAt: attempt.submitted_at,
      showScore,
      score: revealResult && scoreVisible ? attempt.score : null,
      maxScore: revealResult && scoreVisible ? attempt.max_score : null,
      percentage:
        revealResult && scoreVisible && attempt.max_score && attempt.score !== null
          ? Math.round((attempt.score / attempt.max_score) * 100)
          : null,
      passed: revealResult && scoreVisible ? attempt.passed : false,
      submissionFileUrl: attempt.submission_file_url ?? null,
      submissionFileName: attempt.submission_file_name ?? null,
      assessmentAttachmentUrl: assessment.attachment_url ?? null,
      assessmentAttachmentName: assessment.attachment_name ?? null,
      pendingGrading,
      pendingReview: attempt.status === 'submitted' && !releasedToStudent,
      questions: rows.map((row) => {
        const answer = answerByQuestion.get(row.question_id);
        const type = this.questionType(row);
        const correctOptions = row.question.options.filter(
          (option) => option.is_correct,
        );

        return {
          questionId: row.question_id,
          type,
          prompt: row.question.prompt,
          points: scoreVisible ? row.points : null,
          sortOrder: row.sort_order,
          formulaNote: row.question.formula_note ?? null,
          options: row.question.options.map((option) => ({
            id: option.id,
            label: option.label,
            ...(revealResult ? { isCorrect: option.is_correct } : {}),
          })),
          selectedOptionId: answer?.selected_option_id ?? null,
          selectedOptionIds:
            type === 'multiple_choice'
              ? this.normalizeIds(answer?.selected_option_ids)
              : [],
          answerText: answer?.answer_text ?? null,
          graded: answer?.graded ?? false,
          ...(revealResult
            ? {
                correctOptionId: correctOptions[0]?.id ?? null,
                correctOptionIds: correctOptions.map((option) => option.id),
                pointsEarned: scoreVisible
                  ? (answer?.points_earned ?? 0)
                  : null,
              }
            : {}),
          ...(showExpected && type === 'long_answer'
            ? { expectedAnswer: row.question.expected_answer ?? null }
            : {}),
        };
      }),
    };
  }

  /**
   * Whether a student may see an attempt result. Auto-graded attempts are
   * complete once submitted, but older rows may still be stored as
   * `submitted`; they are released as soon as every answer is graded.
   */
  private isAttemptReleased(
    attempt: AssessmentAttempt,
    rows: AssessmentQuestion[],
    answers: AttemptAnswer[],
  ): boolean {
    if (attempt.status === 'graded') return true;
    if (attempt.status !== 'submitted') return false;
    // A file-only assignment waits for the teacher to review it.
    if (rows.length === 0) return false;

    const answerByQuestion = new Map(
      answers.map((answer) => [answer.question_id, answer]),
    );
    return !rows.some(
      (row) =>
        this.questionType(row) === 'long_answer' &&
        !answerByQuestion.get(row.question_id)?.graded,
    );
  }

  async saveSubmissionFile(
    id: number,
    dto: { submission_file_url?: string | null; submission_file_name?: string | null },
    user: UserEntity,
  ) {
    const attempt = await this.findAttemptOrFail(id);
    this.assertAttemptOwner(attempt, user);
    if (attempt.status !== 'in_progress') {
      throw new BadRequestException('This attempt has already been submitted');
    }
    attempt.submission_file_url = dto.submission_file_url ?? null;
    attempt.submission_file_name = dto.submission_file_name ?? null;
    await this.attemptRepository.save(attempt);
    return { saved: true, attemptId: id, submissionFileUrl: attempt.submission_file_url, submissionFileName: attempt.submission_file_name };
  }

  async saveAnswers(id: number, dto: SaveAnswersDto, user: UserEntity) {
    const attempt = await this.findAttemptOrFail(id);
    this.assertAttemptOwner(attempt, user);

    if (attempt.status !== 'in_progress') {
      throw new BadRequestException('This attempt has already been submitted');
    }
    if (attempt.expires_at && new Date() > new Date(attempt.expires_at)) {
      throw new BadRequestException('The time for this attempt has expired');
    }

    const rows = await this.loadQuestions(attempt.assessment_id);
    const rowsByQuestion = new Map(rows.map((row) => [row.question_id, row]));
    const existing = await this.answerRepository.find({
      where: { attempt_id: id },
    });
    const existingByQuestion = new Map(
      existing.map((answer) => [answer.question_id, answer]),
    );

    // Last write wins for duplicate question ids in one payload.
    const byQuestion = new Map(
      dto.answers.map((answer) => [answer.question_id, answer]),
    );

    for (const [questionId, input] of byQuestion) {
      const row = rowsByQuestion.get(questionId);
      if (!row) {
        throw new BadRequestException(
          `Invalid answer for question ${questionId}`,
        );
      }

      const type = this.questionType(row);
      const optionIds = row.question.options.map((option) => option.id);
      const hasOptionId = input.option_id !== undefined;
      const hasOptionIds = input.option_ids !== undefined;
      const hasText = input.answer_text !== undefined;

      if (type === 'single_choice') {
        if (
          !hasOptionId ||
          hasOptionIds ||
          hasText ||
          !optionIds.includes(input.option_id!)
        ) {
          throw new BadRequestException(
            `Invalid answer for question ${questionId}`,
          );
        }
      } else if (type === 'multiple_choice') {
        if (
          !hasOptionIds ||
          hasOptionId ||
          hasText ||
          !input.option_ids!.every((optionId) => optionIds.includes(optionId))
        ) {
          throw new BadRequestException(
            `Invalid answer for question ${questionId}`,
          );
        }
      } else {
        if (!hasText || hasOptionId || hasOptionIds) {
          throw new BadRequestException(
            `Invalid answer for question ${questionId}`,
          );
        }
      }
    }

    const toSave = Array.from(byQuestion).map(([questionId, input]) => {
      const row = rowsByQuestion.get(questionId)!;
      const type = this.questionType(row);
      const answer = existingByQuestion.get(questionId);

      if (type === 'single_choice') {
        if (answer) {
          answer.selected_option_id = input.option_id!;
          answer.selected_option_ids = null;
          answer.answer_text = null;
        } else {
          return this.answerRepository.create({
            attempt_id: id,
            question_id: questionId,
            selected_option_id: input.option_id!,
            selected_option_ids: null,
            answer_text: null,
            points_earned: 0,
            graded: false,
          });
        }
      } else if (type === 'multiple_choice') {
        const optionIds = Array.from(new Set(input.option_ids!)).sort(
          (a, b) => a - b,
        );
        if (answer) {
          answer.selected_option_id = null;
          answer.selected_option_ids = optionIds;
          answer.answer_text = null;
        } else {
          return this.answerRepository.create({
            attempt_id: id,
            question_id: questionId,
            selected_option_id: null,
            selected_option_ids: optionIds,
            answer_text: null,
            points_earned: 0,
            graded: false,
          });
        }
      } else if (answer) {
        answer.selected_option_id = null;
        answer.selected_option_ids = null;
        answer.answer_text = input.answer_text!;
      } else {
        return this.answerRepository.create({
          attempt_id: id,
          question_id: questionId,
          selected_option_id: null,
          selected_option_ids: null,
          answer_text: input.answer_text!,
          points_earned: 0,
          graded: false,
        });
      }

      answer.points_earned = 0;
      answer.graded = false;
      return answer;
    });

    if (toSave.length > 0) {
      await this.answerRepository.save(toSave);
    }

    return { saved: toSave.length, attemptId: id };
  }

  async submitAttempt(id: number, user: UserEntity) {
    const attempt = await this.findAttemptOrFail(id);
    this.assertAttemptOwner(attempt, user);

    // Idempotent: a double-click or retry returns the stored result.
    if (attempt.status !== 'in_progress') {
      return this.attemptView(attempt, attempt.status === 'graded');
    }

    const rows = await this.loadQuestions(attempt.assessment_id);
    const existing = await this.answerRepository.find({
      where: { attempt_id: id },
    });
    const existingByQuestion = new Map(
      existing.map((answer) => [answer.question_id, answer]),
    );
    const assessment = await this.findAssessmentOrFail(attempt.assessment_id);

    let score = 0;
    const graded = rows.map((row) => {
      const type = this.questionType(row);
      const answer = existingByQuestion.get(row.question_id);
      let earned = 0;

      if (type === 'single_choice') {
        const correctOption = row.question.options.find(
          (option) => option.is_correct,
        );
        earned =
          correctOption && answer?.selected_option_id === correctOption.id
            ? row.points
            : 0;
      } else if (type === 'multiple_choice') {
        const correctIds = this.normalizeIds(
          row.question.options
            .filter((option) => option.is_correct)
            .map((option) => option.id),
        );
        earned =
          correctIds.length > 0 &&
          this.sameIds(
            correctIds,
            this.normalizeIds(answer?.selected_option_ids),
          )
            ? row.points
            : 0;
      }

      score += earned;

      const saved =
        answer ??
        this.answerRepository.create({
          attempt_id: id,
          question_id: row.question_id,
        });
      saved.selected_option_id =
        type === 'single_choice' ? (answer?.selected_option_id ?? null) : null;
      saved.selected_option_ids =
        type === 'multiple_choice'
          ? this.normalizeIds(answer?.selected_option_ids)
          : null;
      saved.answer_text =
        type === 'long_answer' ? (answer?.answer_text ?? null) : null;
      saved.points_earned = earned;
      // Long answers stay ungraded until a manager enters points.
      saved.graded = type !== 'long_answer';
      return saved;
    });

    const maxScore = rows.reduce((sum, row) => sum + row.points, 0);
    const pendingGrading = rows.some(
      (row) => this.questionType(row) === 'long_answer',
    );
    // Auto-graded attempts (quizzes/exams without long answers) are complete
    // as soon as they are submitted, so the teacher does not have to release
    // them manually. Attempts with long answers wait for manual grading, and a
    // file-only assignment with no questions is left for the teacher to review.
    const autoGraded = !pendingGrading && rows.length > 0;
    attempt.status = autoGraded ? 'graded' : 'submitted';
    attempt.submitted_at = new Date();
    attempt.score = score;
    attempt.max_score = maxScore;
    attempt.passed =
      !pendingGrading &&
      (assessment.passing_score === null || score >= assessment.passing_score);

    await this.answerRepository.save(graded);
    await this.attemptRepository.save(attempt);

    // Reveal the result right away for auto-graded attempts; `attemptView`
    // still hides it when the teacher turned show_score off. Long-answer and
    // file-only attempts stay hidden until they have been graded.
    return this.attemptView(attempt, autoGraded);
  }

  async finalizeAttempt(id: number, user: UserEntity) {
    assertAssessmentManager(user);
    const attempt = await this.findAttemptOrFail(id);
    if (attempt.status === 'in_progress') {
      throw new BadRequestException('Submit the attempt before grading it');
    }

    const rows = await this.loadQuestions(attempt.assessment_id);
    const answers = await this.answerRepository.find({ where: { attempt_id: id } });
    const answerByQuestion = new Map(answers.map((a) => [a.question_id, a]));
    const pendingGrading = rows.some(
      (candidate) =>
        this.questionType(candidate) === 'long_answer' &&
        !answerByQuestion.get(candidate.question_id)?.graded,
    );
    if (pendingGrading) {
      throw new BadRequestException('Grade all long-answer questions before finalizing');
    }

    const assessment = await this.findAssessmentOrFail(attempt.assessment_id);
    attempt.score = Math.max(
      0,
      rows.reduce(
        (sum, candidate) =>
          sum + (answerByQuestion.get(candidate.question_id)?.points_earned ?? 0),
        0,
      ),
    );
    attempt.max_score = rows.reduce((sum, candidate) => sum + candidate.points, 0);
    attempt.status = 'graded';
    attempt.passed =
      assessment.passing_score === null || (attempt.score ?? 0) >= assessment.passing_score;
    await this.attemptRepository.save(attempt);
    return this.attemptView(attempt, true, true, true);
  }

  async gradeAnswer(
    attemptId: number,
    questionId: number,
    dto: GradeAnswerDto,
    user: UserEntity,
  ) {
    assertAssessmentManager(user);
    const attempt = await this.findAttemptOrFail(attemptId);

    if (attempt.status === 'in_progress') {
      throw new BadRequestException('Submit the attempt before grading it');
    }

    const rows = await this.loadQuestions(attempt.assessment_id);
    const row = rows.find((candidate) => candidate.question_id === questionId);
    if (!row) {
      throw new NotFoundException(
        `Question ${questionId} is not in assessment ${attempt.assessment_id}`,
      );
    }
    // Choice answers are auto-graded on submit, but a teacher may override the
    // result, including a negative value to deduct points for a wrong answer.
    // Long answers still start at zero and can only be awarded up to the
    // question value.
    const type = this.questionType(row);
    const minimumPoints = type === 'long_answer' ? 0 : -row.points;
    if (dto.points < minimumPoints) {
      throw new BadRequestException(
        type === 'long_answer'
          ? 'points cannot be negative for a long-answer question'
          : `points cannot be less than -${row.points} for a choice question`,
      );
    }
    if (dto.points > row.points) {
      throw new BadRequestException(
        `points cannot exceed the question value of ${row.points}`,
      );
    }

    const answers = await this.answerRepository.find({
      where: { attempt_id: attemptId },
    });
    const answer = answers.find(
      (candidate) => candidate.question_id === questionId,
    );
    if (!answer) {
      throw new NotFoundException(`No answer found for question ${questionId}`);
    }

    answer.points_earned = dto.points;
    answer.graded = true;
    await this.answerRepository.save(answer);

    const answerByQuestion = new Map(
      answers.map((candidate) => [candidate.question_id, candidate]),
    );
    const assessment = await this.findAssessmentOrFail(attempt.assessment_id);
    const pendingGrading = rows.some(
      (candidate) =>
        this.questionType(candidate) === 'long_answer' &&
        !answerByQuestion.get(candidate.question_id)?.graded,
    );
    // Negative choice adjustments can cancel out other earned points, but the
    // attempt total never drops below zero.
    attempt.score = Math.max(
      0,
      rows.reduce(
        (sum, candidate) =>
          sum + (answerByQuestion.get(candidate.question_id)?.points_earned ?? 0),
        0,
      ),
    );
    attempt.max_score = rows.reduce(
      (sum, candidate) => sum + candidate.points,
      0,
    );
    attempt.status = pendingGrading ? 'submitted' : 'graded';
    attempt.passed =
      !pendingGrading &&
      (assessment.passing_score === null ||
        attempt.score >= assessment.passing_score);
    await this.attemptRepository.save(attempt);

    return this.attemptView(attempt, true, true, true);
  }

  async getAttempt(id: number, user: UserEntity) {
    const attempt = await this.findAttemptOrFail(id);
    const manager = ASSESSMENT_MANAGER_ROLES.includes(user.role_id);

    if (!manager) {
      this.assertAttemptOwner(attempt, user);
    }

    return this.attemptView(
      attempt,
      manager || attempt.status === 'graded',
      manager || attempt.status === 'graded',
      manager,
    );
  }

  async listAttempts(assessmentId: number, user: UserEntity) {
    const assessment = await this.findAssessmentOrFail(assessmentId);

    const where: FindOptionsWhere<AssessmentAttempt> = {
      assessment_id: assessmentId,
    };
    const manager = ASSESSMENT_MANAGER_ROLES.includes(user.role_id);
    if (!manager) {
      const studentId = resolveElearningStudentId(user);
      await this.assertAssignedAccess(assessment, studentId);
      where.student_id = studentId;
    }

    const rows = await this.attemptRepository.find({
      where,
      order: { started_at: 'DESC', id: 'DESC' },
    });

    if (rows.length === 0) return [];

    const studentIds = Array.from(new Set(rows.map((row) => row.student_id)));
    const students = await this.studentRepository.find({
      where: { id: In(studentIds) },
      select: { id: true, first_name: true, last_name: true, student_code: true },
    });
    const byId = new Map(students.map((s) => [s.id, s]));

    const showScore = manager || (assessment.show_score ?? true);

    // Students need the question types and saved answers to know whether an
    // older `submitted` attempt is already fully auto-graded and can release
    // its score. Managers always see scores.
    const questionRows = manager ? [] : await this.loadQuestions(assessmentId);
    const answersByAttempt = new Map<number, AttemptAnswer[]>();
    if (!manager) {
      const answerRows = await this.answerRepository.find({
        where: { attempt_id: In(rows.map((row) => row.id)) },
      });
      for (const answer of answerRows) {
        const list = answersByAttempt.get(answer.attempt_id) ?? [];
        list.push(answer);
        answersByAttempt.set(answer.attempt_id, list);
      }
    }

    return rows.map((row) => {
      const s = byId.get(row.student_id);
      const released = this.isAttemptReleased(
        row,
        questionRows,
        answersByAttempt.get(row.id) ?? [],
      );
      const revealScore = manager || (showScore && released);
      return {
        ...row,
        showScore,
        score: revealScore ? row.score : null,
        max_score: revealScore ? row.max_score : null,
        passed: revealScore ? row.passed : false,
        student_name: s ? `${s.first_name} ${s.last_name}`.trim() : null,
        student_code: s?.student_code ?? null,
      };
    });
  }

  async getOverview(user: UserEntity) {
    assertAssessmentManager(user);

    const [assessments, attempts, pendingAnswerRows] = await Promise.all([
      this.assessmentRepository.find({
        select: {
          id: true,
          kind: true,
          is_published: true,
          title: true,
          course_id: true,
        },
      }),
      this.attemptRepository.find({
        select: {
          id: true,
          assessment_id: true,
          student_id: true,
          status: true,
          score: true,
          max_score: true,
          submitted_at: true,
          started_at: true,
        },
        order: { submitted_at: 'DESC', started_at: 'DESC', id: 'DESC' },
      }),
      this.answerRepository
        .createQueryBuilder('a')
        .innerJoin('a.question', 'q')
        .innerJoin('a.attempt', 'att')
        .where('q.type = :type', { type: 'long_answer' })
        .andWhere('a.graded = :graded', { graded: false })
        .andWhere('att.status != :ip', { ip: 'in_progress' })
        .select('DISTINCT att.id', 'id')
        .getRawMany(),
    ]);

    const byKind = { quiz: 0, exam: 0, assignment: 0 };
    let published = 0;
    for (const row of assessments) {
      if (row.kind in byKind) byKind[row.kind as keyof typeof byKind] += 1;
      if (row.is_published) published += 1;
    }

    const pendingIds = new Set(
      pendingAnswerRows
        .map((row) => Number(row.id))
        .filter((id) => Number.isInteger(id) && id > 0),
    );

    const scored = attempts.filter(
      (a) =>
        a.max_score &&
        a.max_score > 0 &&
        a.score !== null &&
        ['submitted', 'graded'].includes(a.status),
    );
    const averagePercentage = scored.length
      ? Math.round(
          (scored.reduce(
            (sum, a) => sum + (Number(a.score) / Number(a.max_score)) * 100,
            0,
          ) /
            scored.length) *
            10,
        ) / 10
      : null;

    const recentPending = attempts
      .filter((a) => pendingIds.has(a.id) || a.status === 'submitted')
      .filter((a) => pendingIds.size === 0 ? a.status === 'submitted' : pendingIds.has(a.id))
      .slice(0, 8);

    const studentIds = Array.from(new Set(recentPending.map((a) => a.student_id)));
    const students = studentIds.length
      ? await this.studentRepository.find({
          where: { id: In(studentIds) },
          select: { id: true, first_name: true, last_name: true, student_code: true },
        })
      : [];
    const studentById = new Map(students.map((s) => [s.id, s]));
    const assessmentById = new Map(assessments.map((a) => [a.id, a]));

    return {
      totals: {
        assessments: assessments.length,
        quizzes: byKind.quiz,
        exams: byKind.exam,
        assignments: byKind.assignment,
        published,
        drafts: assessments.length - published,
      },
      attempts: {
        total: attempts.length,
        inProgress: attempts.filter((a) => a.status === 'in_progress').length,
        submitted: attempts.filter((a) => a.status === 'submitted').length,
        graded: attempts.filter((a) => a.status === 'graded').length,
        pendingGrading: pendingIds.size || attempts.filter((a) => a.status === 'submitted').length,
        averagePercentage,
      },
      recentPending: recentPending.map((a) => {
        const s = studentById.get(a.student_id);
        const asmt = assessmentById.get(a.assessment_id);
        return {
          attemptId: a.id,
          assessmentId: a.assessment_id,
          assessmentTitle: asmt?.title ?? `Assessment #${a.assessment_id}`,
          kind: asmt?.kind ?? 'quiz',
          studentId: a.student_id,
          studentName: s ? `${s.first_name} ${s.last_name}`.trim() : `Student #${a.student_id}`,
          studentCode: s?.student_code ?? null,
          submittedAt: a.submitted_at,
          score: a.score,
          maxScore: a.max_score,
          status: a.status,
        };
      }),
    };
  }
}
