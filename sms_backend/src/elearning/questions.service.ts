import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { InjectRepository } from '@nestjs/typeorm'
import { In, Repository } from 'typeorm'

import { Course } from './entities/course.entity'
import { AssessmentQuestion } from './entities/assessment-question.entity'
import { AttemptAnswer } from './entities/attempt-answer.entity'
import { Question } from './entities/question.entity'
import { QuestionOption } from './entities/question-option.entity'
import { assertAssessmentManager } from './elearning-access'
import { CreateQuestionDto, QUESTION_TYPES } from './dto/create-question.dto'
import { UpdateQuestionDto } from './dto/update-question.dto'
import { UserEntity, RoleId } from '../users/entities/user.entity'
import { TeacherSubject } from '../teacher-subjects/entities/teacher-subject.entity'

type OptionLike = { is_correct: boolean }

@Injectable()
export class QuestionsService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(QuestionOption)
    private readonly optionRepository: Repository<QuestionOption>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(AssessmentQuestion)
    private readonly assessmentQuestionRepository: Repository<AssessmentQuestion>,
    @InjectRepository(AttemptAnswer)
    private readonly answerRepository: Repository<AttemptAnswer>,
    @InjectRepository(TeacherSubject)
    private readonly teacherSubjectRepository: Repository<TeacherSubject>,
  ) {}

  private questionType(type?: string): string {
    return type ?? 'single_choice'
  }

  private assertQuestionContent(
    type: string,
    options: OptionLike[] | undefined,
    expectedAnswer: string | null | undefined,
  ): void {
    if (!(QUESTION_TYPES as readonly string[]).includes(type)) {
      throw new BadRequestException(`Unsupported question type: ${type}`)
    }

    if (type === 'long_answer') {
      if (!expectedAnswer || !expectedAnswer.trim()) {
        throw new BadRequestException(
          'expected_answer is required for long_answer questions',
        )
      }
      return
    }

    if (!options || options.length < 2 || options.length > 8) {
      throw new BadRequestException('options must contain between 2 and 8 choices')
    }

    const correctCount = options.filter((option) => option.is_correct).length
    if (type === 'single_choice' && correctCount !== 1) {
      throw new BadRequestException(
        'options must contain exactly one correct answer',
      )
    }
    if (
      type === 'multiple_choice' &&
      (correctCount < 1 || correctCount >= options.length)
    ) {
      throw new BadRequestException(
        'options must contain at least one correct and one incorrect answer',
      )
    }
  }

  private async assertCourseExists(courseId: number): Promise<Course> {
    const course = await this.courseRepository.findOne({
      where: { id: courseId },
    })

    if (!course) {
      throw new NotFoundException(`Course ${courseId} was not found`)
    }

    return course
  }

  /**
   * Teachers may only manage questions for subjects they teach. Admins and head
   * teachers keep full access.
   */
  private async assertCanManageCourseQuestions(
    user: UserEntity,
    course: Course,
  ): Promise<void> {
    if (user.role_id !== RoleId.TEACHER) return

    if (!user.teacher_id) {
      throw new ForbiddenException('No teacher profile is linked to this account')
    }

    if (course.teacher_id === user.teacher_id) return

    const assignment = await this.teacherSubjectRepository.findOne({
      where: {
        teacher: { id: user.teacher_id },
        subject: { id: course.subject_id },
      },
    })

    if (!assignment) {
      throw new ForbiddenException(
        'You can only manage questions for subjects assigned to you',
      )
    }
  }

  private async getCourseForQuestionManagement(
    courseId: number,
    user: UserEntity,
  ): Promise<Course> {
    const course = await this.assertCourseExists(courseId)
    await this.assertCanManageCourseQuestions(user, course)
    return course
  }

  private async findQuestionOrFail(id: number): Promise<Question> {
    const question = await this.questionRepository.findOne({
      where: { id },
      relations: { options: true },
    })

    if (!question) {
      throw new NotFoundException(`Question ${id} was not found`)
    }

    return question
  }

  async create(dto: CreateQuestionDto, user: UserEntity): Promise<Question> {
    assertAssessmentManager(user)
    await this.getCourseForQuestionManagement(dto.course_id, user)

    const type = this.questionType(dto.type)
    const expectedAnswer =
      type === 'long_answer' ? dto.expected_answer?.trim() ?? null : null
    this.assertQuestionContent(type, dto.options, expectedAnswer)

    const question = this.questionRepository.create({
      course_id: dto.course_id,
      type,
      prompt: dto.prompt,
      expected_answer: expectedAnswer,
      formula_note: dto.formula_note?.trim() || null,
      explanation: dto.explanation ?? null,
      points: dto.points ?? 1,
      is_active: true,
      options:
        type === 'long_answer'
          ? []
          : dto.options!.map((option, index) =>
              this.optionRepository.create({
                label: option.label,
                is_correct: option.is_correct,
                sort_order: option.sort_order ?? index,
              }),
            ),
    })

    return this.questionRepository.save(question)
  }

  async list(courseId: number, user: UserEntity): Promise<Question[]> {
    assertAssessmentManager(user)
    await this.getCourseForQuestionManagement(courseId, user)

    return this.questionRepository.find({
      where: { course_id: courseId, is_active: true },
      relations: { options: true },
      order: { id: 'DESC' },
    })
  }

  async findOne(id: number, user: UserEntity): Promise<Question> {
    assertAssessmentManager(user)
    const question = await this.findQuestionOrFail(id)
    await this.getCourseForQuestionManagement(question.course_id, user)
    return question
  }

  async update(
    id: number,
    dto: UpdateQuestionDto,
    user: UserEntity,
  ): Promise<Question> {
    assertAssessmentManager(user)
    const question = await this.findQuestionOrFail(id)
    await this.getCourseForQuestionManagement(question.course_id, user)

    if (dto.course_id !== undefined) {
      await this.getCourseForQuestionManagement(dto.course_id, user)
      question.course_id = dto.course_id
    }

    const type = this.questionType(dto.type ?? question.type)
    if (type === 'long_answer' && dto.options !== undefined) {
      throw new BadRequestException(
        'options are not allowed for long_answer questions',
      )
    }

    const nextOptions =
      dto.options !== undefined ? dto.options : question.options ?? []
    const expectedAnswer =
      type === 'long_answer'
        ? (dto.expected_answer ?? question.expected_answer)?.trim() ?? null
        : null

    this.assertQuestionContent(
      type,
      type === 'long_answer' ? undefined : nextOptions,
      expectedAnswer,
    )

    if (dto.prompt !== undefined) question.prompt = dto.prompt
    if (dto.formula_note !== undefined) {
      question.formula_note = dto.formula_note?.trim() || null
    }
    if (dto.explanation !== undefined) question.explanation = dto.explanation
    if (dto.points !== undefined) question.points = dto.points

    question.type = type
    question.expected_answer = expectedAnswer

    if (type === 'long_answer') {
      // Switching away from choice questions removes their now-unused options.
      if ((question.options ?? []).length > 0) {
        await this.optionRepository.delete({ question_id: id })
        question.options = []
      }
    } else if (dto.options !== undefined) {
      // Replacing options keeps the question id stable. Historical answers
      // pointing at removed options are nulled by the FK on delete.
      await this.optionRepository.delete({ question_id: id })
      question.options = dto.options.map((option, index) =>
        this.optionRepository.create({
          label: option.label,
          is_correct: option.is_correct,
          sort_order: option.sort_order ?? index,
        }),
      )
    }

    return this.questionRepository.save(question)
  }

  async remove(id: number, user: UserEntity) {
    assertAssessmentManager(user)
    const question = await this.findQuestionOrFail(id)
    await this.getCourseForQuestionManagement(question.course_id, user)

    const usedByAssessment = await this.assessmentQuestionRepository.count({
      where: { question_id: id },
    })
    const usedByAttempt = await this.answerRepository.count({
      where: { question_id: id },
    })

    if (usedByAssessment > 0 || usedByAttempt > 0) {
      throw new ConflictException(
        'Detach this question from assessments before deleting it',
      )
    }

    await this.optionRepository.delete({ question_id: id })
    await this.questionRepository.delete({ id })

    return { deleted: true, id }
  }

  /** Validate a set of ids as one batch when attaching questions. */
  async findByCourseAndIds(courseId: number, ids: number[]): Promise<Question[]> {
    const uniqueIds = Array.from(new Set(ids))

    return this.questionRepository.find({
      where: { id: In(uniqueIds), course_id: courseId, is_active: true },
    })
  }
}
