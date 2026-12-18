import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common'

import { InjectRepository } from '@nestjs/typeorm'

import {
  FindOptionsWhere,
  ILike,
  Repository,
} from 'typeorm'

import { Score } from './entities/score.entity'
import { Student } from '../students/entities/student.entity'
import { ClassEntity } from '../classes/entities/class.entity'
import { NotificationsService } from '../notifications/notifications.service'

import { CreateScoreDto } from './dto/create.score.dto'
import { UpdateScoreDto } from './dto/update.score.dto'
import { FindScoresQueryDto } from './dto/find-scores-query.dto'

import { getSemesterForMonth } from './score-period'
import {
  totalMaxScore,
  validateSubjectMarks,
} from './score-rules'

type SubjectScores = Pick<
  Score,
  | 'math'
  | 'khmer'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'geography'
  | 'history'
  | 'english'
>

type ScorePeriod = {
  year: number
  month: number
  class_name: string
}

@Injectable()
export class ScoresService implements OnModuleInit {
  private readonly logger = new Logger(ScoresService.name)

  // explicit properties to ensure TypeScript recognizes the repositories
  private readonly scoreRepository: Repository<Score>
  private readonly studentRepository: Repository<Student>
  private readonly classRepository: Repository<ClassEntity>
  private readonly notificationsService: NotificationsService

  constructor(
    @InjectRepository(Score)
    scoreRepository: Repository<Score>,

    @InjectRepository(Student)
    studentRepository: Repository<Student>,

    @InjectRepository(ClassEntity)
    classRepository: Repository<ClassEntity>,

    notificationsService: NotificationsService,
  ) {
    this.scoreRepository = scoreRepository
    this.studentRepository = studentRepository
    this.classRepository = classRepository
    this.notificationsService = notificationsService
  }

  // ======================
  // LIFECYCLE
  // ======================

  /**
   * Existing rows are migrated to month 1 / semester 1 / the current year by
   * the column defaults. Recalculate their ranks once so historical rows are
   * also ranked per class and month.
   */
  async onModuleInit() {
    const scores = await this.scoreRepository.find()

    if (scores.length === 0) {
      return
    }

    const periods = new Map<string, ScorePeriod>()
    const recalculated: Score[] = []

    for (const score of scores) {
      const period = this.periodOf(score)
      periods.set(
        `${period.year}|${period.month}|${period.class_name}`,
        period,
      )

      // Historical rows were averaged against a fixed 500 full marks. Bring
      // them in line with the grade-aware full-mark rule so old and new
      // report cards agree.
      const result = this.calculateResult(score, score.class_name)
      if (score.average !== result.average || score.grade !== result.grade) {
        score.average = result.average
        score.grade = result.grade
        recalculated.push(score)
      }
    }

    if (recalculated.length > 0) {
      await this.scoreRepository.save(recalculated)
    }

    for (const period of periods.values()) {
      await this.updateRanks(
        period.year,
        period.month,
        [period.class_name],
      )
    }
  }

  // ======================
  // HELPERS
  // ======================

  private currentYear(): number {
    return new Date().getFullYear()
  }

  private periodOf(score: Score): ScorePeriod {
    return {
      year: Number(score.year) || this.currentYear(),
      month: Number(score.month) || 1,
      class_name: score.class_name,
    }
  }

  private fullName(student: Student): string {
    return `${student.first_name} ${student.last_name}`.trim()
  }

  /**
   * A score can be created from a selected student instead of a typed name.
   * The student record is then the source of truth for name, class and gender.
   * Name-only payloads are left untouched for backwards compatibility.
   */
  private async resolveStudent<T extends CreateScoreDto | UpdateScoreDto>(
    dto: T,
  ): Promise<T> {
    // Treat an invalid / NaN student id as a legacy name-only payload instead
    // of letting Postgres fail with `invalid input syntax for type integer`.
    const studentId = Number(dto.student_id)
    if (dto.student_id == null || !Number.isInteger(studentId) || studentId <= 0) {
      return dto
    }

    const student = await this.studentRepository.findOne({
      where: { id: studentId },
    })

    if (!student) {
      throw new NotFoundException(
        `Student with id ${studentId} not found`,
      )
    }

    let className = dto.class_name

    if (student.class_id != null) {
      const classEntity = await this.classRepository.findOne({
        where: { id: student.class_id },
      })

      if (classEntity) {
        className = classEntity.name
      }
    }

    if (!className) {
      throw new BadRequestException(
        'The selected student is not assigned to a class',
      )
    }

    return {
      ...dto,
      student_name: this.fullName(student),
      class_name: className,
      gender: student.gender || dto.gender || '',
    } as T
  }

  /**
   * The DTO enforces absolute bounds. This check applies the grade-aware
   * rule after the class has been resolved from the selected student.
   */
  private assertValidMarks(
    values: SubjectScores,
    className?: string | null,
  ): void {
    const errors = validateSubjectMarks(
      values as Record<string, number | undefined>,
      className,
    )

    if (errors.length > 0) {
      throw new BadRequestException(
        `Invalid subject marks: ${errors.join(', ')}`,
      )
    }
  }

  private calculateResult(values: SubjectScores, className?: string | null) {
    // ======================
    // TOTAL
    // ======================

    const total =
      values.math +
      values.khmer +
      values.physics +
      values.chemistry +
      values.biology +
      values.geography +
      values.history +
      values.english

    // ======================
    // AVERAGE (%)
    // ======================

    const average = Number(
      ((total / totalMaxScore(className)) * 100).toFixed(2),
    )

    // ======================
    // GRADE
    // ======================

    const grade =
      average >= 90
        ? 'A'
        : average >= 80
          ? 'B'
          : average >= 70
            ? 'C'
            : average >= 60
              ? 'D'
              : 'F'

    return { total, average, grade }
  }

  /**
   * Rank students inside one class for a single month. Each month is a
   * separate result, so ranks never leak between months or classes.
   */
  private async updateRanks(
    year: number,
    month: number,
    classNames: string[],
  ) {
    const uniqueClassNames = Array.from(
      new Set(classNames.filter(Boolean)),
    )

    for (const className of uniqueClassNames) {
      const scores = await this.scoreRepository.find({
        where: {
          year,
          month,
          class_name: className,
        },
        order: {
          total: 'DESC',
          id: 'ASC',
        },
      })

      const changed: Score[] = []

      scores.forEach((score, index) => {
        const rank = `${index + 1}`

        if (score.rank !== rank) {
          score.rank = rank
          changed.push(score)
        }
      })

      if (changed.length > 0) {
        await this.scoreRepository.save(changed)
      }
    }
  }

  // ======================
  // CREATE
  // ======================

  async create(dto: CreateScoreDto) {
    const resolved = await this.resolveStudent(dto)

    const year = resolved.year ?? this.currentYear()
    const month = resolved.month
    const semester = getSemesterForMonth(month)

    this.assertValidMarks(resolved, resolved.class_name)
    const result = this.calculateResult(resolved, resolved.class_name)

    const score = this.scoreRepository.create({
      ...resolved,

      student_id: resolved.student_id ?? null,

      year,
      month,
      semester,

      ...result,

      rank: '-',
    })

    const saved = await this.scoreRepository.save(score)

    await this.updateRanks(year, month, [saved.class_name])

    // Best-effort: notification failure must not break score creation.
    if (dto.student_id != null) {
      try {
        await this.notificationsService.notifyStudent(dto.student_id, {
          type: 'score_created',
          title: 'New score available',
          body: `Your result for month ${month} / ${year} has been recorded.`,
          link: '/my-results',
          data: { score_id: saved.id, month, year },
        })
      } catch (error) {
        this.logger.warn(
          `Failed to emit score_created notification for score ${saved.id}`,
          error instanceof Error ? error.stack : String(error),
        )
      }
    }

    return await this.findOne(saved.id)
  }

  // ======================
  // GET ALL
  // ======================

  async findAll(query: FindScoresQueryDto = {}) {
    const where: FindOptionsWhere<Score> = {}

    if (query.year !== undefined) {
      where.year = query.year
    }

    if (query.month !== undefined) {
      where.month = query.month
    }

    if (query.semester !== undefined) {
      where.semester = query.semester
    }

    if (query.class_name) {
      where.class_name = query.class_name
    }

    if (query.search) {
      where.student_name = ILike(`%${query.search}%`)
    }

    return await this.scoreRepository.find({
      where,

      order: {
        year: 'DESC',
        month: 'DESC',
        class_name: 'ASC',
        total: 'DESC',
      },
    })
  }

  // ======================
  // GET MY SCORES (student)
  // ======================

  async findMine(user: { student_id?: number | null }, query: FindScoresQueryDto = {}) {
    const studentId = Number(user.student_id)
    if (!Number.isInteger(studentId) || studentId <= 0) {
      throw new NotFoundException('No student record is linked to this account')
    }

    const student = await this.studentRepository.findOne({ where: { id: studentId } })
    if (!student) {
      throw new NotFoundException('Student record not found')
    }

    const where: FindOptionsWhere<Score> = {}
    if (query.year !== undefined) where.year = query.year
    if (query.month !== undefined) where.month = query.month
    if (query.semester !== undefined) where.semester = query.semester

    const fullName = this.fullName(student)
    const [byId, byName] = await Promise.all([
      this.scoreRepository.find({
        where: { ...where, student_id: studentId },
        order: { year: 'DESC', month: 'DESC', id: 'DESC' },
      }),
      this.scoreRepository.find({
        where: { ...where, student_name: ILike(`%${fullName}%`) },
        order: { year: 'DESC', month: 'DESC', id: 'DESC' },
      }),
    ])

    const normalize = (value?: string | null) =>
      (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

    const seen = new Set<number>()
    const merged: Score[] = []
    for (const score of [...byId, ...byName]) {
      if (seen.has(score.id)) continue
      if (score.student_id != null && score.student_id !== studentId) continue
      if (score.student_id == null && normalize(score.student_name) !== normalize(fullName)) {
        continue
      }
      seen.add(score.id)
      merged.push(score)
    }

    merged.sort((a, b) => b.year - a.year || b.month - a.month || b.total - a.total)
    return merged
  }

  // ======================
  // GET ONE
  // ======================

  async findOne(id: number) {
    const score = await this.scoreRepository.findOne({
      where: { id },
    })

    if (!score) {
      throw new NotFoundException('Score not found')
    }

    return score
  }

  // ======================
  // ENROLLED STUDENT ROSTER
  // ======================

  /**
   * Every enrolled student for a period, together with the result they already
   * have (if any). With no class_name the roster covers all classes so the
   * Scores view can list enrolled students before they have any marks.
   */
  async getRoster(query: FindScoresQueryDto) {
    const {
      class_name,
      month = 1,
      year = this.currentYear(),
    } = query

    let classId: number | undefined
    let classNamesById = new Map<number, string>()

    if (class_name) {
      const classEntity = await this.classRepository.findOne({
        where: { name: class_name },
      })

      if (!classEntity) {
        return []
      }

      classId = classEntity.id
      classNamesById.set(classEntity.id, classEntity.name)
    } else {
      const allClasses = await this.classRepository.find()
      classNamesById = new Map(
        allClasses.map((item) => [item.id, item.name]),
      )
    }

    const students = await this.studentRepository.find({
      ...(classId !== undefined ? { where: { class_id: classId } } : {}),
      order: {
        last_name: 'ASC',
        first_name: 'ASC',
      },
    })

    // Students without a valid class are not enrolled in a grade.
    const enrolled = students.filter((student) =>
      class_name ? true : classNamesById.has(student.class_id),
    )

    if (enrolled.length === 0) {
      return []
    }

    const scores = await this.scoreRepository.find({
      where: {
        ...(class_name ? { class_name } : {}),
        month,
        year,
      },
    })

    const byStudentId = new Map<number, Score>()
    const unlinked = [...scores]

    for (const score of scores) {
      if (score.student_id != null) {
        byStudentId.set(score.student_id, score)
        const index = unlinked.indexOf(score)
        if (index !== -1) {
          unlinked.splice(index, 1)
        }
      }
    }

    const normalize = (value?: string | null) =>
      (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

    return enrolled.map((student) => {
      const studentClassName =
        class_name ?? classNamesById.get(student.class_id) as string
      const studentName = this.fullName(student)
      let score = byStudentId.get(student.id)

      // Older rows only stored a name. Match them back so the roster knows a
      // result already exists instead of showing the student as unscored.
      if (!score) {
        const index = unlinked.findIndex(
          (item) =>
            normalize(item.student_name) === normalize(studentName) &&
            item.class_name === studentClassName,
        )

        if (index !== -1) {
          score = unlinked[index]
          unlinked.splice(index, 1)
        }
      }

      return {
        student_id: student.id,
        student_code: student.student_code,
        student_name: studentName,
        class_name: studentClassName,
        gender: student.gender,
        score_id: score?.id ?? null,
        has_score: Boolean(score),
        month,
        year,
        semester: getSemesterForMonth(month),
        math: score?.math ?? null,
        khmer: score?.khmer ?? null,
        physics: score?.physics ?? null,
        chemistry: score?.chemistry ?? null,
        biology: score?.biology ?? null,
        geography: score?.geography ?? null,
        history: score?.history ?? null,
        english: score?.english ?? null,
        total: score?.total ?? null,
        average: score?.average ?? null,
        grade: score?.grade ?? null,
        rank: score?.rank ?? null,
      }
    })
  }

  // ======================
  // UPDATE
  // ======================

  async update(
    id: number,
    dto: UpdateScoreDto,
  ) {
    const current = await this.findOne(id)

    const previous = this.periodOf(current)

    const resolved = await this.resolveStudent(dto)

    // Do not overwrite the link with `undefined` on name-only updates.
    const { student_id, ...fields } = resolved
    const merged = this.scoreRepository.merge(current, fields)

    if (student_id != null) {
      merged.student_id = student_id
    }

    merged.month = dto.month ?? current.month
    merged.year = dto.year ?? current.year
    merged.semester = getSemesterForMonth(merged.month)

    this.assertValidMarks(merged, merged.class_name)
    Object.assign(merged, this.calculateResult(merged, merged.class_name))

    const saved = await this.scoreRepository.save(merged)

    const next = this.periodOf(saved)

    await this.updateRanks(
      next.year,
      next.month,
      [next.class_name],
    )

    const periodChanged =
      previous.year !== next.year ||
      previous.month !== next.month ||
      previous.class_name !== next.class_name

    if (periodChanged) {
      await this.updateRanks(
        previous.year,
        previous.month,
        [previous.class_name],
      )
    }

    return await this.findOne(saved.id)
  }

  // ======================
  // DELETE
  // ======================

  async remove(id: number) {
    const score = await this.findOne(id)

    const { year, month, class_name } = this.periodOf(score)

    await this.scoreRepository.remove(score)

    // ======================
    // UPDATE RANKS
    // ======================

    await this.updateRanks(year, month, [class_name])

    return {
      message: 'Deleted successfully',
    }
  }
}
