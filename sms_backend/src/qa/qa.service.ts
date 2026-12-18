import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { In, Repository } from 'typeorm'

import { ASSESSMENT_MANAGER_ROLES } from '../auth/decorators/roles.decorator'
import { Course } from '../elearning/entities/course.entity'
import { Lesson } from '../elearning/entities/lesson.entity'
import { NotificationsService } from '../notifications/notifications.service'
import { Student } from '../students/entities/student.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { ROLE_LABELS, RoleId, UserEntity } from '../users/entities/user.entity'

import { CreateAnswerDto } from './dto/create-answer.dto'
import { CreateQuestionDto } from './dto/create-question.dto'
import { CreateReportDto } from './dto/create-report.dto'
import { FindQuestionsQueryDto } from './dto/find-questions-query.dto'
import { FindReportsQueryDto } from './dto/find-reports-query.dto'
import { ModerateContentDto } from './dto/moderate-content.dto'
import { ResolveReportDto } from './dto/resolve-report.dto'
import { VerifyAnswerDto } from './dto/verify-answer.dto'
import { QaAnswer } from './entities/qa-answer.entity'
import { QaNotification } from './entities/qa-notification.entity'
import { QaQuestion } from './entities/qa-question.entity'
import { QaReport } from './entities/qa-report.entity'
import { QaVote } from './entities/qa-vote.entity'

/** Auto-hide content once this many distinct users have reported it. */
export const AUTO_HIDE_REPORT_THRESHOLD = 3

@Injectable()
export class QaService {
  private readonly logger = new Logger(QaService.name)

  constructor(
    @InjectRepository(QaQuestion)
    private readonly questionRepository: Repository<QaQuestion>,
    @InjectRepository(QaAnswer)
    private readonly answerRepository: Repository<QaAnswer>,
    @InjectRepository(QaVote)
    private readonly voteRepository: Repository<QaVote>,
    @InjectRepository(QaReport)
    private readonly reportRepository: Repository<QaReport>,
    @InjectRepository(QaNotification)
    private readonly notificationRepository: Repository<QaNotification>,
    @InjectRepository(Student)
    private readonly studentRepository: Repository<Student>,
    @InjectRepository(Subject)
    private readonly subjectRepository: Repository<Subject>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(Lesson)
    private readonly lessonRepository: Repository<Lesson>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly notificationsService: NotificationsService,
  ) {}

  private isStaff(user: UserEntity): boolean {
    return ASSESSMENT_MANAGER_ROLES.includes(user.role_id)
  }

  private assertStaff(user: UserEntity): void {
    if (!this.isStaff(user)) {
      throw new ForbiddenException(
        'Only teachers, head teachers and admins can moderate help hub content',
      )
    }
  }

  private async resolveStudent(user: UserEntity): Promise<Student> {
    if (user.role_id !== RoleId.STUDENT) {
      throw new ForbiddenException('Only students can access this help hub route')
    }

    if (!user.student_id) {
      throw new ForbiddenException(
        'No student record is linked to this account',
      )
    }

    const student = await this.studentRepository.findOne({
      where: { id: user.student_id },
    })

    if (!student) {
      throw new ForbiddenException(
        'No student record is linked to this account',
      )
    }

    return student
  }

  private studentName(student: Student | null | undefined): string {
    if (!student) return 'Student'

    const name = [student.first_name, student.last_name]
      .filter(Boolean)
      .join(' ')
      .trim()

    return name || `Student #${student.id}`
  }

  private userDisplayName(user: UserEntity | null | undefined): string {
    if (!user) return 'User'

    if (user.student) {
      const name = this.studentName(user.student)
      if (name !== 'Student') return name
    }

    return user.full_name?.trim() || user.username || `User #${user.id}`
  }

  private toQuestionView(
    question: QaQuestion,
    user: UserEntity,
    options: { hasVoted?: boolean } = {},
  ): Record<string, unknown> {
    const isAuthor =
      user.role_id === RoleId.STUDENT &&
      user.student_id === question.student_id

    return {
      id: question.id,
      title: question.title,
      body: question.body,
      status: question.status,
      subject_id: question.subject_id,
      subject_name: question.subject?.name ?? null,
      subject_code: question.subject?.code ?? null,
      subject_emoji: question.subject?.emoji ?? null,
      class_id: question.class_id,
      class_name: question.studentClass?.name ?? null,
      course_id: question.course_id,
      lesson_id: question.lesson_id,
      answer_count: question.answer_count,
      vote_count: question.vote_count ?? 0,
      view_count: question.view_count,
      accepted_answer_id: question.accepted_answer_id,
      is_hidden: question.is_hidden,
      hidden_reason: question.hidden_reason,
      created_at: question.created_at,
      updated_at: question.updated_at,
      last_activity_at: question.last_activity_at,
      author: {
        id: question.student?.id ?? question.student_id,
        name: this.studentName(question.student),
        role: ROLE_LABELS[RoleId.STUDENT],
        class_name: question.studentClass?.name ?? null,
      },
      is_mine: isAuthor,
      has_voted: options.hasVoted ?? false,
      can_vote: !question.is_hidden && !isAuthor,
      can_accept: isAuthor && !question.is_hidden,
      can_delete: isAuthor,
      can_moderate: this.isStaff(user),
      can_report: !isAuthor && !question.is_hidden,
      can_answer: !question.is_hidden,
    }
  }

  private toAnswerView(
    answer: QaAnswer,
    question: QaQuestion,
    user: UserEntity,
    options: { hasVoted?: boolean } = {},
  ): Record<string, unknown> {
    const isQuestionAuthor =
      user.role_id === RoleId.STUDENT &&
      user.student_id === question.student_id
    const isMine = answer.author_user_id === user.id

    return {
      id: answer.id,
      question_id: answer.question_id,
      body: answer.body,
      is_accepted: answer.is_accepted,
      is_verified: answer.is_verified ?? false,
      verified_at: answer.verified_at ?? null,
      is_hidden: answer.is_hidden,
      hidden_reason: answer.hidden_reason,
      vote_count: answer.vote_count ?? 0,
      has_voted: options.hasVoted ?? false,
      created_at: answer.created_at,
      updated_at: answer.updated_at,
      author: {
        user_id: answer.author_user_id,
        student_id: answer.author?.student_id ?? null,
        name: this.userDisplayName(answer.author),
        role: answer.author
          ? ROLE_LABELS[answer.author.role_id] || 'staff'
          : 'staff',
        class_name:
          answer.author?.student_id != null
            ? question.studentClass?.name ?? null
            : null,
      },
      is_mine: isMine,
      can_vote: !answer.is_hidden && !question.is_hidden && !isMine,
      can_accept:
        isQuestionAuthor &&
        !answer.is_accepted &&
        !answer.is_hidden &&
        !question.is_hidden,
      can_delete: isMine,
      can_moderate: this.isStaff(user),
      can_report: !isMine && !answer.is_hidden && !question.is_hidden,
      can_verify:
        this.isStaff(user) &&
        !isMine &&
        !answer.is_hidden &&
        !question.is_hidden,
    }
  }

  private toReportView(report: QaReport): Record<string, unknown> {
    return {
      id: report.id,
      target_type: report.target_type,
      target_id: report.target_id,
      reason: report.reason,
      details: report.details,
      status: report.status,
      created_at: report.created_at,
      updated_at: report.updated_at,
      reviewed_at: report.reviewed_at,
      reporter: {
        id: report.reporter_user_id,
        name: this.userDisplayName(report.reporter),
      },
    }
  }

  private baseQuestionQuery() {
    return this.questionRepository
      .createQueryBuilder('question')
      .leftJoinAndSelect('question.student', 'student')
      .leftJoinAndSelect('question.subject', 'subject')
      .leftJoinAndSelect('question.studentClass', 'studentClass')
  }

  private async findQuestionForUser(
    id: number,
    user: UserEntity,
  ): Promise<QaQuestion> {
    const query = this.baseQuestionQuery().where('question.id = :id', { id })

    if (!this.isStaff(user)) {
      const student = await this.resolveStudent(user)
      query
        .andWhere('question.class_id = :classId', {
          classId: student.class_id,
        })
        .andWhere('question.is_hidden = false')
    }

    const question = await query.getOne()

    if (!question) {
      throw new NotFoundException(`Question ${id} was not found`)
    }

    return question
  }

  private async findAnswerView(
    id: number,
    question: QaQuestion,
    user: UserEntity,
  ): Promise<Record<string, unknown>> {
    const answer = await this.answerRepository
      .createQueryBuilder('answer')
      .leftJoinAndSelect('answer.author', 'author')
      .leftJoinAndSelect('author.student', 'answerStudent')
      .where('answer.id = :id', { id })
      .getOne()

    if (!answer) {
      throw new NotFoundException(`Answer ${id} was not found`)
    }

    const hasVoted = Boolean(
      await this.voteRepository.findOne({
        where: {
          target_type: 'answer',
          target_id: id,
          user_id: user.id,
        },
      }),
    )

    return this.toAnswerView(answer, question, user, { hasVoted })
  }

  private async votedTargetIds(
    targetType: string,
    targetIds: number[],
    userId: number,
  ): Promise<Set<number>> {
    if (targetIds.length === 0) return new Set()

    const votes = await this.voteRepository.find({
      where: {
        target_type: targetType,
        target_id: In(targetIds),
        user_id: userId,
      },
    })

    return new Set(votes.map((vote) => vote.target_id))
  }

  private async findStudentUserId(
    studentId: number,
  ): Promise<number | null> {
    const user = await this.userRepository.findOne({
      where: { student_id: studentId },
    })

    return user?.id ?? null
  }

  private async createNotification(
    targetUserId: number | null | undefined,
    type: string,
    questionId: number | null,
    answerId: number | null,
    actorUserId: number,
  ): Promise<void> {
    // Never notify the person who triggered the action.
    if (!targetUserId || targetUserId === actorUserId) return

    try {
      await this.notificationRepository.save(
        this.notificationRepository.create({
          user_id: targetUserId,
          type,
          question_id: questionId,
          answer_id: answerId,
          actor_user_id: actorUserId,
          is_read: false,
        }),
      )
    } catch (error) {
      // Best-effort: notification failure must not break the triggering action.
      this.logger.warn(
        `Failed to create QA notification (${type}) for user ${targetUserId}`,
        error instanceof Error ? error.stack : String(error),
      )
    }

    // Mirror into the unified notification center (best-effort).
    try {
      const typeMap: Record<string, { type: string; title: string; body: string }> = {
        answer: {
          type: 'qa_answer',
          title: 'New answer to your question',
          body: 'Someone posted an answer to your question.',
        },
        accepted: {
          type: 'qa_accepted',
          title: 'Your answer was accepted',
          body: 'The question author accepted your answer.',
        },
        verified: {
          type: 'qa_verified',
          title: 'Your answer was verified',
          body: 'A teacher verified your answer.',
        },
      }

      const mapped = typeMap[type]
      if (mapped) {
        await this.notificationsService.notifyUser(targetUserId, {
          type: mapped.type,
          title: mapped.title,
          body: mapped.body,
          link: `/help-hub?question=${questionId}`,
          data: { question_id: questionId, answer_id: answerId },
        })
      }
    } catch (error) {
      this.logger.warn(
        `Failed to mirror QA notification (${type}) for user ${targetUserId}`,
        error instanceof Error ? error.stack : String(error),
      )
    }
  }

  async listQuestions(user: UserEntity, query: FindQuestionsQueryDto = {}) {
    const page = query.page ?? 1
    const limit = Math.min(query.limit ?? 20, 50)
    const student = this.isStaff(user) ? null : await this.resolveStudent(user)

    const builder = this.baseQuestionQuery()

    if (student) {
      builder
        .andWhere('question.class_id = :classId', {
          classId: student.class_id,
        })
        .andWhere('question.is_hidden = false')
    }

    if (query.subject_id) {
      builder.andWhere('question.subject_id = :subjectId', {
        subjectId: query.subject_id,
      })
    }

    if (query.status) {
      builder.andWhere('question.status = :status', { status: query.status })
    }

    if (query.mine) {
      if (student) {
        builder.andWhere('question.student_id = :studentId', {
          studentId: student.id,
        })
      } else {
        // Staff accounts cannot author questions in v1.
        builder.andWhere('1 = 0')
      }
    }

    const search = query.search?.trim()
    if (search) {
      builder.andWhere(
        '(LOWER(question.title) LIKE :search OR LOWER(question.body) LIKE :search)',
        { search: `%${search.toLowerCase()}%` },
      )
    }

    switch (query.sort) {
      case 'oldest':
        builder.orderBy('question.created_at', 'ASC')
        break
      case 'unanswered':
        builder
          .orderBy('question.answer_count', 'ASC')
          .addOrderBy('question.created_at', 'DESC')
        break
      case 'top':
        builder
          .orderBy('question.vote_count', 'DESC')
          .addOrderBy('question.last_activity_at', 'DESC')
        break
      default:
        builder.orderBy('question.last_activity_at', 'DESC')
    }

    const [questions, total] = await builder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount()

    const votedIds = await this.votedTargetIds(
      'question',
      questions.map((question) => question.id),
      user.id,
    )

    return {
      questions: questions.map((question) =>
        this.toQuestionView(question, user, {
          hasVoted: votedIds.has(question.id),
        }),
      ),
      total,
      page,
      limit,
    }
  }

  async getQuestion(
    id: number,
    user: UserEntity,
    options: { incrementView?: boolean } = {},
  ) {
    const question = await this.findQuestionForUser(id, user)

    if (options.incrementView !== false) {
      await this.questionRepository.increment({ id }, 'view_count', 1)
      question.view_count += 1
    }

    const builder = this.answerRepository
      .createQueryBuilder('answer')
      .leftJoinAndSelect('answer.author', 'author')
      .leftJoinAndSelect('author.student', 'answerStudent')
      .where('answer.question_id = :id', { id })

    if (!this.isStaff(user)) {
      builder.andWhere('answer.is_hidden = false')
    }

    const answers = await builder
      .orderBy('answer.is_accepted', 'DESC')
      .addOrderBy('answer.is_verified', 'DESC')
      .addOrderBy('answer.vote_count', 'DESC')
      .addOrderBy('answer.created_at', 'ASC')
      .getMany()

    const [questionVote, votedAnswerIds] = await Promise.all([
      this.voteRepository.findOne({
        where: {
          target_type: 'question',
          target_id: id,
          user_id: user.id,
        },
      }),
      this.votedTargetIds(
        'answer',
        answers.map((answer) => answer.id),
        user.id,
      ),
    ])

    return {
      ...this.toQuestionView(question, user, {
        hasVoted: Boolean(questionVote),
      }),
      answers: answers.map((answer) =>
        this.toAnswerView(answer, question, user, {
          hasVoted: votedAnswerIds.has(answer.id),
        }),
      ),
    }
  }

  async createQuestion(dto: CreateQuestionDto, user: UserEntity) {
    const student = await this.resolveStudent(user)

    const subject = await this.subjectRepository.findOne({
      where: { id: dto.subject_id },
    })

    if (!subject) {
      throw new BadRequestException('Subject was not found')
    }

    let courseId = dto.course_id ?? null
    const lessonId = dto.lesson_id ?? null

    if (lessonId) {
      const lesson = await this.lessonRepository.findOne({
        where: { id: lessonId },
      })

      if (!lesson) {
        throw new BadRequestException('Lesson was not found')
      }

      if (courseId && lesson.course_id !== courseId) {
        throw new BadRequestException(
          'Lesson does not belong to the selected course',
        )
      }

      courseId = lesson.course_id
    }

    if (courseId) {
      const course = await this.courseRepository.findOne({
        where: { id: courseId },
      })

      if (!course) {
        throw new BadRequestException('Course was not found')
      }

      if (Number(course.subject_id) !== Number(dto.subject_id)) {
        throw new BadRequestException(
          'Course does not match the selected subject',
        )
      }
    }

    const question = this.questionRepository.create({
      student_id: student.id,
      class_id: student.class_id,
      subject_id: dto.subject_id,
      course_id: courseId,
      lesson_id: lessonId,
      title: dto.title.trim(),
      body: dto.body.trim(),
      status: 'open',
      answer_count: 0,
      vote_count: 0,
      view_count: 0,
      last_activity_at: new Date(),
    })

    const saved = await this.questionRepository.save(question)

    return this.getQuestion(saved.id, user, { incrementView: false })
  }

  async deleteQuestion(id: number, user: UserEntity) {
    const student = await this.resolveStudent(user)
    const question = await this.findQuestionForUser(id, user)

    if (question.student_id !== student.id) {
      throw new ForbiddenException('Only the question author can delete it')
    }

    await this.purgeQuestionRelations(question.id)
    await this.questionRepository.remove(question)

    return { message: 'Question deleted successfully' }
  }

  private async purgeQuestionRelations(questionId: number): Promise<void> {
    const answers = await this.answerRepository.find({
      where: { question_id: questionId },
      select: { id: true },
    })
    const answerIds = answers.map((answer) => answer.id)

    await this.voteRepository.delete({
      target_type: 'question',
      target_id: questionId,
    })
    await this.reportRepository.delete({
      target_type: 'question',
      target_id: questionId,
    })
    await this.notificationRepository.delete({ question_id: questionId })

    if (answerIds.length > 0) {
      await this.voteRepository.delete({
        target_type: 'answer',
        target_id: In(answerIds),
      })
      await this.reportRepository.delete({
        target_type: 'answer',
        target_id: In(answerIds),
      })
      await this.notificationRepository.delete({ answer_id: In(answerIds) })
    }
  }

  async createAnswer(
    questionId: number,
    dto: CreateAnswerDto,
    user: UserEntity,
  ) {
    const question = await this.findQuestionForUser(questionId, user)

    if (question.is_hidden) {
      throw new ForbiddenException('This question is hidden')
    }

    const answer = this.answerRepository.create({
      question_id: question.id,
      author_user_id: user.id,
      body: dto.body.trim(),
    })

    const saved = await this.answerRepository.save(answer)

    await this.questionRepository.update(question.id, {
      answer_count: question.answer_count + 1,
      status: question.status === 'open' ? 'answered' : question.status,
      last_activity_at: new Date(),
    })

    const authorUserId = await this.findStudentUserId(question.student_id)
    await this.createNotification(
      authorUserId,
      'answer',
      question.id,
      saved.id,
      user.id,
    )

    return this.findAnswerView(saved.id, question, user)
  }

  async deleteAnswer(id: number, user: UserEntity) {
    const answer = await this.answerRepository.findOne({ where: { id } })

    if (!answer) {
      throw new NotFoundException(`Answer ${id} was not found`)
    }

    if (answer.author_user_id !== user.id) {
      throw new ForbiddenException('Only the answer author can delete it')
    }

    const question = await this.questionRepository.findOne({
      where: { id: answer.question_id },
    })

    if (!question) {
      throw new NotFoundException(`Question ${answer.question_id} was not found`)
    }

    await this.purgeAnswerRelations(answer.id)
    await this.answerRepository.remove(answer)

    const remaining = Math.max(0, question.answer_count - 1)
    let status = question.status
    let acceptedAnswerId = question.accepted_answer_id

    if (question.accepted_answer_id === answer.id) {
      acceptedAnswerId = null
      status = remaining > 0 ? 'answered' : 'open'
    } else if (status === 'open' && remaining > 0) {
      status = 'answered'
    }

    await this.questionRepository.update(question.id, {
      answer_count: remaining,
      accepted_answer_id: acceptedAnswerId,
      status,
      last_activity_at: new Date(),
    })

    return { message: 'Answer deleted successfully' }
  }

  private async purgeAnswerRelations(answerId: number): Promise<void> {
    await this.voteRepository.delete({
      target_type: 'answer',
      target_id: answerId,
    })
    await this.reportRepository.delete({
      target_type: 'answer',
      target_id: answerId,
    })
    await this.notificationRepository.delete({ answer_id: answerId })
  }

  async acceptAnswer(id: number, user: UserEntity) {
    const answer = await this.answerRepository.findOne({ where: { id } })

    if (!answer) {
      throw new NotFoundException(`Answer ${id} was not found`)
    }

    const question = await this.findQuestionForUser(answer.question_id, user)

    if (
      user.role_id !== RoleId.STUDENT ||
      user.student_id !== question.student_id
    ) {
      throw new ForbiddenException(
        'Only the question author can accept an answer',
      )
    }

    if (answer.is_hidden || answer.question_id !== question.id) {
      throw new NotFoundException(`Answer ${id} was not found`)
    }

    const wasAccepted = answer.is_accepted

    await this.questionRepository.manager.transaction(async (manager) => {
      await manager.update(
        QaAnswer,
        { question_id: question.id },
        { is_accepted: false },
      )
      await manager.update(QaAnswer, { id: answer.id }, { is_accepted: true })
      await manager.update(QaQuestion, { id: question.id }, {
        accepted_answer_id: answer.id,
        status: 'resolved',
        last_activity_at: new Date(),
      })
    })

    if (!wasAccepted) {
      await this.createNotification(
        answer.author_user_id,
        'accepted',
        question.id,
        answer.id,
        user.id,
      )
    }

    return this.getQuestion(question.id, user, { incrementView: false })
  }

  async verifyAnswer(
    id: number,
    dto: VerifyAnswerDto,
    user: UserEntity,
  ) {
    this.assertStaff(user)

    const answer = await this.answerRepository.findOne({ where: { id } })

    if (!answer) {
      throw new NotFoundException(`Answer ${id} was not found`)
    }

    const question = await this.findQuestionForUser(answer.question_id, user)

    if (answer.author_user_id === user.id) {
      throw new ForbiddenException('You cannot verify your own answer')
    }

    if (answer.is_hidden || question.is_hidden) {
      throw new ForbiddenException('Hidden content cannot be verified')
    }

    const becameVerified = dto.verified && !answer.is_verified

    await this.answerRepository.update(id, {
      is_verified: dto.verified,
      verified_by: dto.verified ? user.id : null,
      verified_at: dto.verified ? new Date() : null,
    })

    if (becameVerified) {
      await this.createNotification(
        answer.author_user_id,
        'verified',
        question.id,
        answer.id,
        user.id,
      )
    }

    return this.findAnswerView(id, question, user)
  }

  private async toggleVoteRecord(
    targetType: 'question' | 'answer',
    targetId: number,
    user: UserEntity,
    currentCount: number,
  ): Promise<{ voted: boolean; vote_count: number }> {
    const existing = await this.voteRepository.findOne({
      where: {
        target_type: targetType,
        target_id: targetId,
        user_id: user.id,
      },
    })

    if (existing) {
      await this.voteRepository.remove(existing)
      return { voted: false, vote_count: Math.max(0, currentCount - 1) }
    }

    await this.voteRepository.save(
      this.voteRepository.create({
        target_type: targetType,
        target_id: targetId,
        user_id: user.id,
      }),
    )

    return { voted: true, vote_count: currentCount + 1 }
  }

  async voteQuestion(id: number, user: UserEntity) {
    const question = await this.findQuestionForUser(id, user)

    if (question.is_hidden) {
      throw new ForbiddenException('This question is hidden')
    }

    if (
      user.role_id === RoleId.STUDENT &&
      user.student_id === question.student_id
    ) {
      throw new ForbiddenException('You cannot vote on your own question')
    }

    const result = await this.toggleVoteRecord(
      'question',
      id,
      user,
      question.vote_count ?? 0,
    )

    await this.questionRepository.update(id, { vote_count: result.vote_count })

    return { target_type: 'question', target_id: id, ...result }
  }

  async voteAnswer(id: number, user: UserEntity) {
    const answer = await this.answerRepository.findOne({ where: { id } })

    if (!answer) {
      throw new NotFoundException(`Answer ${id} was not found`)
    }

    const question = await this.findQuestionForUser(answer.question_id, user)

    if (question.is_hidden || answer.is_hidden) {
      throw new ForbiddenException('This answer is hidden')
    }

    if (answer.author_user_id === user.id) {
      throw new ForbiddenException('You cannot vote on your own answer')
    }

    const result = await this.toggleVoteRecord(
      'answer',
      id,
      user,
      answer.vote_count ?? 0,
    )

    await this.answerRepository.update(id, { vote_count: result.vote_count })

    return { target_type: 'answer', target_id: id, ...result }
  }

  async createReport(dto: CreateReportDto, user: UserEntity) {
    let question: QaQuestion
    let answer: QaAnswer | null = null

    if (dto.target_type === 'answer') {
      answer = await this.answerRepository.findOne({
        where: { id: dto.target_id },
      })

      if (!answer) {
        throw new NotFoundException(`Answer ${dto.target_id} was not found`)
      }

      question = await this.findQuestionForUser(answer.question_id, user)

      if (answer.author_user_id === user.id) {
        throw new BadRequestException('You cannot report your own answer')
      }
    } else {
      question = await this.findQuestionForUser(dto.target_id, user)

      if (
        user.role_id === RoleId.STUDENT &&
        user.student_id === question.student_id
      ) {
        throw new BadRequestException('You cannot report your own question')
      }
    }

    const existing = await this.reportRepository.findOne({
      where: {
        reporter_user_id: user.id,
        target_type: dto.target_type,
        target_id: dto.target_id,
      },
    })

    if (existing) {
      throw new BadRequestException('You already reported this content')
    }

    const report = await this.reportRepository.save(
      this.reportRepository.create({
        reporter_user_id: user.id,
        target_type: dto.target_type,
        target_id: dto.target_id,
        reason: dto.reason,
        details: dto.details?.trim() || null,
        status: 'pending',
      }),
    )

    const pendingCount = await this.reportRepository.count({
      where: {
        target_type: dto.target_type,
        target_id: dto.target_id,
        status: 'pending',
      },
    })

    if (pendingCount >= AUTO_HIDE_REPORT_THRESHOLD) {
      const hiddenFields = {
        is_hidden: true,
        hidden_by: null,
        hidden_reason: 'Auto-hidden after multiple reports',
      }

      if (dto.target_type === 'answer') {
        await this.answerRepository.update(dto.target_id, hiddenFields)
      } else {
        await this.questionRepository.update(dto.target_id, hiddenFields)
      }
    }

    const saved = await this.reportRepository.findOne({
      where: { id: report.id },
      relations: { reporter: { student: true } },
    })

    return this.toReportView(saved ?? report)
  }

  async listReports(user: UserEntity, query: FindReportsQueryDto = {}) {
    this.assertStaff(user)

    const page = query.page ?? 1
    const limit = Math.min(query.limit ?? 20, 50)

    const [reports, total] = await this.reportRepository.findAndCount({
      where: query.status ? { status: query.status } : {},
      relations: { reporter: { student: true } },
      order: { created_at: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    })

    const questionIds = [
      ...new Set(
        reports
          .filter((report) => report.target_type === 'question')
          .map((report) => report.target_id),
      ),
    ]
    const answerIds = [
      ...new Set(
        reports
          .filter((report) => report.target_type === 'answer')
          .map((report) => report.target_id),
      ),
    ]

    const questions = questionIds.length
      ? await this.questionRepository.find({
          where: { id: In(questionIds) },
          relations: { student: true, studentClass: true },
        })
      : []
    const answers = answerIds.length
      ? await this.answerRepository.find({
          where: { id: In(answerIds) },
          relations: { author: { student: true }, question: true },
        })
      : []

    const questionMap = new Map(questions.map((question) => [question.id, question]))
    const answerMap = new Map(answers.map((answer) => [answer.id, answer]))

    return {
      reports: reports.map((report) => {
        const base = this.toReportView(report)

        if (report.target_type === 'answer') {
          const answer = answerMap.get(report.target_id)
          return {
            ...base,
            target: answer
              ? {
                  type: 'answer',
                  id: answer.id,
                  question_id: answer.question_id,
                  question_title: answer.question?.title ?? null,
                  body: answer.body,
                  author_name: this.userDisplayName(answer.author),
                  is_hidden: answer.is_hidden,
                }
              : null,
          }
        }

        const question = questionMap.get(report.target_id)
        return {
          ...base,
          target: question
            ? {
                type: 'question',
                id: question.id,
                title: question.title,
                body: question.body,
                author_name: this.studentName(question.student),
                is_hidden: question.is_hidden,
              }
            : null,
        }
      }),
      total,
      page,
      limit,
    }
  }

  async resolveReport(id: number, dto: ResolveReportDto, user: UserEntity) {
    this.assertStaff(user)

    const report = await this.reportRepository.findOne({
      where: { id },
      relations: { reporter: { student: true } },
    })

    if (!report) {
      throw new NotFoundException(`Report ${id} was not found`)
    }

    if (report.status !== 'pending') {
      throw new BadRequestException('This report has already been reviewed')
    }

    if (dto.hidden !== undefined) {
      const hiddenFields = {
        is_hidden: dto.hidden,
        hidden_by: dto.hidden ? user.id : null,
        hidden_reason: dto.hidden ? 'Hidden while reviewing reports' : null,
      }

      if (report.target_type === 'answer') {
        await this.answerRepository.update(report.target_id, hiddenFields)
      } else {
        await this.questionRepository.update(report.target_id, hiddenFields)
      }
    }

    await this.reportRepository.update(id, {
      status: dto.status,
      reviewed_by: user.id,
      reviewed_at: new Date(),
    })

    return {
      id,
      status: dto.status,
      reviewed_at: new Date(),
      target_type: report.target_type,
      target_id: report.target_id,
      hidden: dto.hidden ?? null,
    }
  }

  async listNotifications(user: UserEntity) {
    const notifications = await this.notificationRepository.find({
      where: { user_id: user.id },
      relations: { actor: { student: true } },
      order: { created_at: 'DESC' },
      take: 50,
    })

    const questionIds = [
      ...new Set(
        notifications
          .map((notification) => notification.question_id)
          .filter((id): id is number => id !== null && id !== undefined),
      ),
    ]

    const questions = questionIds.length
      ? await this.questionRepository.find({
          where: { id: In(questionIds) },
          select: { id: true, title: true },
        })
      : []

    const titleMap = new Map(
      questions.map((question) => [question.id, question.title]),
    )

    const unreadCount = await this.notificationRepository.count({
      where: { user_id: user.id, is_read: false },
    })

    return {
      notifications: notifications.map((notification) => ({
        id: notification.id,
        type: notification.type,
        is_read: notification.is_read,
        created_at: notification.created_at,
        question_id: notification.question_id,
        question_title: notification.question_id
          ? titleMap.get(notification.question_id) ?? null
          : null,
        answer_id: notification.answer_id,
        actor: notification.actor
          ? {
              name: this.userDisplayName(notification.actor),
              role:
                ROLE_LABELS[notification.actor.role_id] || 'staff',
            }
          : null,
      })),
      unread_count: unreadCount,
    }
  }

  async markNotificationsRead(user: UserEntity) {
    const result = await this.notificationRepository.update(
      { user_id: user.id, is_read: false },
      { is_read: true },
    )

    return { updated: result.affected ?? 0 }
  }

  async moderateQuestion(
    id: number,
    dto: ModerateContentDto,
    user: UserEntity,
  ) {
    this.assertStaff(user)
    await this.findQuestionForUser(id, user)

    await this.questionRepository.update(id, {
      is_hidden: dto.hidden,
      hidden_by: dto.hidden ? user.id : null,
      hidden_reason: dto.hidden ? dto.reason?.trim() || null : null,
    })

    return this.getQuestion(id, user, { incrementView: false })
  }

  async moderateAnswer(
    id: number,
    dto: ModerateContentDto,
    user: UserEntity,
  ) {
    this.assertStaff(user)

    const answer = await this.answerRepository.findOne({ where: { id } })

    if (!answer) {
      throw new NotFoundException(`Answer ${id} was not found`)
    }

    const question = await this.findQuestionForUser(answer.question_id, user)

    await this.answerRepository.update(id, {
      is_hidden: dto.hidden,
      hidden_by: dto.hidden ? user.id : null,
      hidden_reason: dto.hidden ? dto.reason?.trim() || null : null,
    })

    return this.findAnswerView(id, question, user)
  }

  async listSubjects(user: UserEntity) {
    const student = this.isStaff(user) ? null : await this.resolveStudent(user)

    const builder = this.questionRepository
      .createQueryBuilder('question')
      .select('question.subject_id', 'subject_id')
      .addSelect('COUNT(*)::int', 'count')
      .where('question.is_hidden = false')

    if (student) {
      builder.andWhere('question.class_id = :classId', {
        classId: student.class_id,
      })
    }

    const rows = await builder
      .groupBy('question.subject_id')
      .getRawMany<{ subject_id: number | string; count: number | string }>()

    const counts = new Map(
      rows.map((row) => [Number(row.subject_id), Number(row.count)]),
    )

    const subjects = await this.subjectRepository.find({
      order: { name: 'ASC' },
    })

    return subjects.map((subject) => ({
      id: subject.id,
      name: subject.name,
      code: subject.code,
      emoji: subject.emoji,
      question_count: counts.get(subject.id) ?? 0,
    }))
  }
}
