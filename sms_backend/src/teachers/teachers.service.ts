import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { ILike, In, Repository } from 'typeorm'

import { escapeLike } from '../common/like.util'
import { Subject } from '../subjects/entities/subject.entity'
import { TeacherSubject } from '../teacher-subjects/entities/teacher-subject.entity'

import { CreateTeacherDto } from './dto/create.teacher.dto'
import { FindTeachersQueryDto } from './dto/find-teachers-query.dto'
import { UpdateTeacherDto } from './dto/update-teacher.dto'
import { Teacher } from './entities/teacher.entity'
import { isTeachingPosition } from './teacher-positions'

// Fixed identifier map: user input selects a key, never SQL text.
const TEACHER_SORT_COLUMNS = {
  id: 'teacher.id',
  first_name: 'teacher.first_name',
  last_name: 'teacher.last_name',
  email: 'teacher.email',
  position: 'teacher.position',
  main_subject: 'teacher.main_subject',
  created_at: 'teacher.created_at',
} as const

export interface TeacherSubjectView {
  id: number
  name: string
}

export type TeacherView = Teacher & {
  position: string
  subjects: TeacherSubjectView[]
  subject_ids: number[]
}

@Injectable()
export class TeachersService {
  constructor(
    @InjectRepository(Teacher)
    private readonly teacherRepository: Repository<Teacher>,
    @InjectRepository(TeacherSubject)
    private readonly teacherSubjectRepository: Repository<TeacherSubject>,
    @InjectRepository(Subject)
    private readonly subjectRepository: Repository<Subject>,
  ) {}

  // GET ALL TEACHERS (optional search, filter and pagination)
  async findAll(query: FindTeachersQueryDto = {}) {
    const {
      search,
      main_subject,
      sort = 'id',
      order = 'DESC',
      page,
      limit,
    } = query

    const currentPage = page ?? 1
    const pageSize = limit ?? 20
    const paginated = page !== undefined || limit !== undefined

    const emptyResult = () =>
      paginated
        ? {
            data: [],
            meta: {
              total: 0,
              page: currentPage,
              limit: pageSize,
              totalPages: 0,
            },
          }
        : []

    const qb = this.teacherRepository.createQueryBuilder('teacher')

    if (search?.trim()) {
      const term = `%${escapeLike(search.trim())}%`
      qb.andWhere(
        `(teacher.first_name ILIKE :term ESCAPE '\\'
          OR teacher.last_name ILIKE :term ESCAPE '\\'
          OR teacher.email ILIKE :term ESCAPE '\\'
          OR teacher.main_subject ILIKE :term ESCAPE '\\')`,
        { term },
      )
    }

    if (main_subject?.trim()) {
      // Match any assigned subject, not only the primary one.
      const matchingSubjects = await this.subjectRepository.find({
        where: { name: ILike(`%${escapeLike(main_subject.trim())}%`) },
        select: { id: true },
      })
      const links = matchingSubjects.length
        ? await this.teacherSubjectRepository.find({
            where: { subject: { id: In(matchingSubjects.map((s) => s.id)) } },
            relations: { teacher: true },
          })
        : []

      const teacherIds = links.map((link) => Number(link.teacher.id))
      if (!teacherIds.length) return emptyResult()

      qb.andWhere('teacher.id IN (:...teacherIds)', { teacherIds })
    }

    qb.orderBy(TEACHER_SORT_COLUMNS[sort], order)

    if (!paginated) {
      return this.attachSubjects(await qb.getMany())
    }

    const [data, total] = await qb
      .skip((currentPage - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount()

    return this.attachSubjects({
      data,
      meta: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
      },
    })
  }

  // GET ONE TEACHER
  async findOne(id: number): Promise<TeacherView> {
    const teacher = await this.teacherRepository.findOne({
      where: { id },
    })

    if (!teacher) {
      throw new NotFoundException('Teacher not found')
    }

    return this.attachOne(teacher)
  }

  // CREATE TEACHER
  async create(createTeacherDto: CreateTeacherDto): Promise<TeacherView> {
    await this.ensureEmailAvailable(createTeacherDto.email)

    const position = createTeacherDto.position ?? 'teacher'
    const subjects = await this.resolveSubjects(
      createTeacherDto.subject_ids,
      position,
    )

    try {
      const teacher = this.teacherRepository.create({
        first_name: createTeacherDto.first_name,
        last_name: createTeacherDto.last_name,
        gender: createTeacherDto.gender,
        email: createTeacherDto.email,
        phone: createTeacherDto.phone,
        position,
        main_subject: subjects[0]?.name ?? null,
        photo_url: createTeacherDto.photo_url ?? null,
      })
      const saved = await this.teacherRepository.save(teacher)
      await this.syncSubjects(saved.id, subjects)
      return this.attachOne(saved)
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Failed to create teacher',
      )
    }
  }

  // UPDATE TEACHER
  async update(
    id: number,
    updateTeacherDto: UpdateTeacherDto,
  ): Promise<TeacherView> {
    const teacher = await this.findOne(id)

    if (updateTeacherDto.email) {
      await this.ensureEmailAvailable(updateTeacherDto.email, id)
    }

    const position = updateTeacherDto.position ?? teacher.position
    const subjectIdsProvided = updateTeacherDto.subject_ids !== undefined
    const positionChanged = updateTeacherDto.position !== undefined &&
      updateTeacherDto.position !== teacher.position

    let subjects: Subject[] | undefined
    if (subjectIdsProvided || positionChanged) {
      subjects = await this.resolveSubjects(
        subjectIdsProvided ? updateTeacherDto.subject_ids : [],
        position,
      )
    }

    const { subject_ids: _subjectIds, ...fields } = updateTeacherDto
    const saved = await this.teacherRepository.save({
      ...teacher,
      ...fields,
      position,
      ...(subjects ? { main_subject: subjects[0]?.name ?? null } : {}),
    })

    if (subjects) {
      await this.syncSubjects(id, subjects)
    }

    return this.attachOne({ ...teacher, ...saved } as Teacher)
  }

  // DELETE TEACHER
  async remove(id: number) {
    const teacher = await this.findOne(id)
    await this.teacherSubjectRepository.delete({ teacher: { id } })
    return await this.teacherRepository.remove(teacher as Teacher)
  }

  /** Validate and order the requested subject ids, preserving input order. */
  private async resolveSubjects(
    subjectIds: number[] | undefined,
    position: string,
  ): Promise<Subject[]> {
    if (!isTeachingPosition(position) || !subjectIds?.length) return []

    const ids = [...new Set(subjectIds.map(Number))]
    const subjects = await this.subjectRepository.find({
      where: { id: In(ids) },
    })

    if (subjects.length !== ids.length) {
      throw new BadRequestException('One or more subjects do not exist')
    }

    const byId = new Map(subjects.map((subject) => [Number(subject.id), subject]))
    return ids.map((id) => byId.get(id)!)
  }

  private async syncSubjects(teacherId: number, subjects: Subject[]) {
    await this.teacherSubjectRepository.delete({ teacher: { id: teacherId } })

    if (!subjects.length) return

    const links = subjects.map((subject) =>
      this.teacherSubjectRepository.create({
        teacher: { id: teacherId } as Teacher,
        subject,
      }),
    )
    await this.teacherSubjectRepository.save(links)
  }

  private async attachOne(teacher: Teacher): Promise<TeacherView> {
    const links = await this.teacherSubjectRepository.find({
      where: { teacher: { id: teacher.id } },
      relations: { subject: true },
      order: { id: 'ASC' },
    })

    const subjects = links
      .map((link) => link.subject)
      .filter((subject): subject is Subject => Boolean(subject))
      .map((subject) => ({ id: Number(subject.id), name: subject.name }))

    return {
      ...teacher,
      subjects,
      subject_ids: subjects.map((subject) => subject.id),
    }
  }

  private async attachSubjects(
    result: Teacher | Teacher[] | { data: Teacher[]; meta: unknown },
  ): Promise<TeacherView | TeacherView[] | { data: TeacherView[]; meta: unknown }> {
    if (!Array.isArray(result) && !('data' in result)) {
      return this.attachOne(result)
    }

    const list = Array.isArray(result) ? result : result.data
    if (!list.length) {
      return Array.isArray(result) ? [] : { ...result, data: [] }
    }

    const links = await this.teacherSubjectRepository.find({
      where: { teacher: { id: In(list.map((teacher) => teacher.id)) } },
      relations: { teacher: true, subject: true },
      order: { id: 'ASC' },
    })

    const byTeacher = new Map<number, TeacherSubjectView[]>()
    for (const link of links) {
      if (!link.subject) continue
      const teacherId = Number(link.teacher.id)
      const entries = byTeacher.get(teacherId) ?? []
      entries.push({ id: Number(link.subject.id), name: link.subject.name })
      byTeacher.set(teacherId, entries)
    }

    const views = list.map((teacher) => {
      const subjects = byTeacher.get(Number(teacher.id)) ?? []
      return {
        ...teacher,
        subjects,
        subject_ids: subjects.map((subject) => subject.id),
      }
    })

    return Array.isArray(result) ? views : { ...result, data: views }
  }

  private async ensureEmailAvailable(email?: string, ignoreId?: number) {
    if (!email) {
      return
    }

    const existing = await this.teacherRepository.findOne({
      where: { email },
    })

    if (existing && existing.id !== ignoreId) {
      throw new BadRequestException(`Email "${email}" is already in use`)
    }
  }
}
