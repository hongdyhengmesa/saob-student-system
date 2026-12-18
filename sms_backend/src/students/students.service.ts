import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'

import { Attendance } from '../attendance/entities/attendance.entity'
import { NotificationsService } from '../notifications/notifications.service'
import { Student } from './entities/student.entity'
import { CreateStudentDto } from './dto/create-student.dto'
import { UpdateStudentDto } from './dto/update-student.dto'
import { FindStudentsQueryDto } from './dto/find-students-query.dto'
import { escapeLike } from '../common/like.util'

// Map the public sort names to fixed SQL identifiers. Nothing from the query
// string is ever concatenated into the ORDER BY expression.
const STUDENT_SORT_COLUMNS = {
  id: 'student.id',
  student_code: 'student.student_code',
  first_name: 'student.first_name',
  last_name: 'student.last_name',
  email: 'student.email',
  class_id: 'student.class_id',
  gpa: 'student.gpa',
  status: 'student.status',
} as const

@Injectable()
export class StudentsService {
  private readonly logger = new Logger(StudentsService.name);

  constructor(
    @InjectRepository(Student)
    private readonly studentRepository: Repository<Student>,
    @InjectRepository(Attendance)
    private readonly attendanceRepository: Repository<Attendance>,
    private readonly notificationsService: NotificationsService,
  ) {}

  // GET ALL (optional search, filter and pagination)
  async findAll(query: FindStudentsQueryDto = {}) {
    const {
      search,
      class_id,
      status,
      sort = 'id',
      order = 'DESC',
      page,
      limit,
    } = query

    const qb = this.studentRepository.createQueryBuilder('student')

    if (search?.trim()) {
      const term = `%${escapeLike(search.trim())}%`
      qb.andWhere(
        `(student.first_name ILIKE :term ESCAPE '\\'
          OR student.last_name ILIKE :term ESCAPE '\\'
          OR student.student_code ILIKE :term ESCAPE '\\'
          OR student.email ILIKE :term ESCAPE '\\')`,
        { term },
      )
    }

    if (class_id !== undefined) {
      qb.andWhere('student.class_id = :class_id', { class_id })
    }

    if (status?.trim()) {
      qb.andWhere('LOWER(student.status) = LOWER(:status)', {
        status: status.trim(),
      })
    }

    qb.orderBy(STUDENT_SORT_COLUMNS[sort], order)

    // Without page/limit we keep the legacy array response so existing
    // clients keep working. Pagination is opt-in via query params.
    if (page === undefined && limit === undefined) {
      return qb.getMany()
    }

    const currentPage = page ?? 1
    const pageSize = limit ?? 20

    const [data, total] = await qb
      .skip((currentPage - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount()

    return {
      data,
      meta: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    }
  }

  // CREATE
  async create(createStudentDto: CreateStudentDto, actorUserId?: number) {
    await this.ensureUniqueFields(
      createStudentDto.student_code,
      createStudentDto.email,
    )

    try {
      const student = this.studentRepository.create({
        ...createStudentDto,
        gpa: createStudentDto.gpa ?? null,
        photo_url: createStudentDto.photo_url ?? null,
      })
      const saved = await this.studentRepository.save(student)

      // Best-effort: notification failure must not break enrollment.
      try {
        const name = [saved.first_name, saved.last_name]
          .filter(Boolean)
          .join(' ')
          .trim() || `Student #${saved.id}`

        await this.notificationsService.notifyUsersByRole(
          [1, 2, 3, 4],
          {
            type: 'student_enrolled',
            title: 'New student enrolled',
            body: `${name} joined the school.`,
            link: '/students',
            data: { student_id: saved.id },
          },
          actorUserId,
        )
      } catch (error) {
        this.logger.warn(
          `Failed to emit student_enrolled notification for student ${saved.id}`,
          error instanceof Error ? error.stack : String(error),
        )
      }

      return saved
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Failed to create student',
      )
    }
  }

  // FIND ONE
  async findOne(id: number) {
    const student = await this.studentRepository.findOne({
      where: { id },
    })

    if (!student) {
      throw new NotFoundException('Student not found')
    }

    return student
  }

  // UPDATE
  async update(id: number, updateStudentDto: UpdateStudentDto) {
    const student = await this.findOne(id)

    await this.ensureUniqueFields(
      updateStudentDto.student_code,
      updateStudentDto.email,
      id,
    )

    Object.assign(student, updateStudentDto)

    return await this.studentRepository.save(student)
  }

  // DELETE
  async remove(id: number) {
    const student = await this.findOne(id)

    // Remove dependent attendance rows first. The relation also uses
    // ON DELETE CASCADE, but doing it here keeps deletes working when schema
    // synchronization is disabled (e.g. in production).
    await this.attendanceRepository.delete({
      student: { id: student.id },
    })

    return await this.studentRepository.remove(student)
  }

  /**
   * Reject duplicate student codes / emails before they reach the database.
   * Pass `ignoreId` when updating so a student can keep its own values.
   */
  private async ensureUniqueFields(
    studentCode?: string,
    email?: string,
    ignoreId?: number,
  ) {
    if (studentCode) {
      const existing = await this.studentRepository.findOne({
        where: { student_code: studentCode },
      })

      if (existing && existing.id !== ignoreId) {
        throw new BadRequestException(
          `Student code "${studentCode}" is already in use`,
        )
      }
    }

    if (email) {
      const existing = await this.studentRepository.findOne({
        where: { email },
      })

      if (existing && existing.id !== ignoreId) {
        throw new BadRequestException(`Email "${email}" is already in use`)
      }
    }
  }
}
