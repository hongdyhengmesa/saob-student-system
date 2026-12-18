import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { InjectRepository } from '@nestjs/typeorm'
import { FindOptionsWhere, In, Repository, SelectQueryBuilder } from 'typeorm'

import { ACADEMIC_MANAGER_ROLES } from '../auth/decorators/roles.decorator'
import { ClassEntity } from '../classes/entities/class.entity'
import { Student } from '../students/entities/student.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { RoleId, UserEntity } from '../users/entities/user.entity'

import { CreateCourseDto } from './dto/create-course.dto'
import { CreateLessonDto } from './dto/create-lesson.dto'
import { EnrollStudentsDto } from './dto/enroll-students.dto'
import { FindCoursesQueryDto } from './dto/find-courses-query.dto'
import { UpdateCourseDto } from './dto/update-course.dto'
import { UpdateLessonDto } from './dto/update-lesson.dto'
import { UpdateProgressDto } from './dto/update-progress.dto'
import { Course } from './entities/course.entity'
import { Enrollment } from './entities/enrollment.entity'
import { Lesson } from './entities/lesson.entity'
import { LessonProgress } from './entities/lesson-progress.entity'

@Injectable()
export class ElearningService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(Lesson)
    private readonly lessonRepository: Repository<Lesson>,
    @InjectRepository(Enrollment)
    private readonly enrollmentRepository: Repository<Enrollment>,
    @InjectRepository(LessonProgress)
    private readonly progressRepository: Repository<LessonProgress>,
    @InjectRepository(Student)
    private readonly studentRepository: Repository<Student>,
    // Registered so relation metadata resolves; course filters use the FK
    // columns directly and therefore do not need joins here.
    @InjectRepository(ClassEntity)
    private readonly classRepository: Repository<ClassEntity>,
    @InjectRepository(Subject)
    private readonly subjectRepository: Repository<Subject>,
  ) {}

  private assertManager(user: UserEntity): void {
    if (!ACADEMIC_MANAGER_ROLES.includes(user.role_id)) {
      throw new ForbiddenException('Only academic managers can manage courses')
    }
  }

  private resolveStudentId(user: UserEntity): number {
    if (user.role_id !== RoleId.STUDENT) {
      throw new ForbiddenException('Only students can access learning routes')
    }

    if (!user.student_id) {
      throw new ForbiddenException(
        'No student record is linked to this account',
      )
    }

    return user.student_id
  }

  private async findCourseOrFail(id: number): Promise<Course> {
    const course = await this.courseRepository.findOne({ where: { id } })

    if (!course) {
      throw new NotFoundException(`Course ${id} was not found`)
    }

    return course
  }

  private async findLessonOrFail(id: number): Promise<Lesson> {
    const lesson = await this.lessonRepository.findOne({ where: { id } })

    if (!lesson) {
      throw new NotFoundException(`Lesson ${id} was not found`)
    }

    return lesson
  }

  private async findStudentClassId(studentId: number): Promise<number | null> {
    const student = await this.studentRepository.findOne({
      where: { id: studentId },
      select: { id: true, class_id: true },
    })

    return student?.class_id ?? null
  }

  /**
   * Students can learn in a published course when they are enrolled in it, when
   * the course targets their class, or when the course is open to all classes
   * (`class_id = null`).
   */
  private async canAccessCourse(
    course: Course,
    studentId: number,
  ): Promise<boolean> {
    const enrollment = await this.enrollmentRepository.findOne({
      where: { course_id: course.id, student_id: studentId },
      select: { id: true },
    })
    if (enrollment) return true

    if (course.status !== 'published') return false
    if (course.class_id === null || course.class_id === undefined) return true

    const studentClassId = await this.findStudentClassId(studentId)
    return (
      studentClassId !== null &&
      Number(studentClassId) === Number(course.class_id)
    )
  }

  private async assertCourseAccessForStudent(
    course: Course,
    studentId: number,
  ): Promise<void> {
    if (!(await this.canAccessCourse(course, studentId))) {
      throw new ForbiddenException('You are not enrolled in this course')
    }
  }

  private async assertCourseAccess(
    courseId: number,
    user: UserEntity,
  ): Promise<Course> {
    const course = await this.findCourseOrFail(courseId)

    if (user.role_id === RoleId.STUDENT) {
      await this.assertCourseAccessForStudent(
        course,
        this.resolveStudentId(user),
      )
    }

    return course
  }

  /** video/pdf/link lessons need a URL; text lessons need inline body text. */
  private assertLessonContent(
    dto: Pick<CreateLessonDto, 'type' | 'content_url' | 'body'>,
  ): void {
    if (
      ['video', 'pdf', 'link'].includes(dto.type) &&
      !dto.content_url?.trim()
    ) {
      throw new BadRequestException(
        'content_url is required for video, pdf and link lessons',
      )
    }

    if (dto.type === 'text' && !dto.body?.trim()) {
      throw new BadRequestException('body is required for text lessons')
    }
  }

  async listCourses(user: UserEntity, query: FindCoursesQueryDto = {}) {
    const qb: SelectQueryBuilder<Course> = this.courseRepository.createQueryBuilder(
      'course',
    )

    if (query.subjectId !== undefined) {
      qb.andWhere('course.subject_id = :subjectId', {
        subjectId: query.subjectId,
      })
    }

    if (query.classId !== undefined) {
      qb.andWhere('course.class_id = :classId', { classId: query.classId })
    }

    if (query.semester !== undefined) {
      qb.andWhere('course.semester = :semester', { semester: query.semester })
    }

    if (query.year !== undefined) {
      qb.andWhere('course.year = :year', { year: query.year })
    }

    if (query.status !== undefined) {
      qb.andWhere('course.status = :status', { status: query.status })
    }

    if (user.role_id === RoleId.STUDENT) {
      const studentId = this.resolveStudentId(user)
      const studentClassId = await this.findStudentClassId(studentId)
      const access: string[] = [
        'EXISTS (SELECT 1 FROM enrollments enrollment ' +
          'WHERE enrollment.course_id = course.id ' +
          'AND enrollment.student_id = :studentId)',
        // Courses with no class are open to every grade.
        'course.class_id IS NULL',
      ]
      const params: Record<string, number | string> = { studentId }

      // A published course assigned to the student's class is visible even
      // without an explicit enrollment row.
      if (studentClassId !== null) {
        access.push('course.class_id = :studentClassId')
        params.studentClassId = studentClassId
      }

      qb.andWhere('course.status = :publishedStatus', {
        publishedStatus: 'published',
      })
      qb.andWhere(`(${access.join(' OR ')})`, params)
    }

    return qb.orderBy('course.id', 'DESC').getMany()
  }

  async listMyCourses(user: UserEntity) {
    const courses = await this.listCourses(user, {})

    if (user.role_id !== RoleId.STUDENT) {
      return courses
    }

    // Expose whether the student has formally enrolled so the UI can offer an
    // Enroll action for class courses they can already access.
    const studentId = this.resolveStudentId(user)
    const enrollments = await this.enrollmentRepository.find({
      where: { student_id: studentId },
      select: { course_id: true },
    })
    const enrolledIds = new Set(enrollments.map((row) => row.course_id))

    return courses.map((course) => ({
      ...course,
      is_enrolled: enrolledIds.has(course.id),
    }))
  }

  async getCourse(id: number, user: UserEntity) {
    return this.assertCourseAccess(id, user)
  }

  async createCourse(dto: CreateCourseDto, user: UserEntity) {
    this.assertManager(user)

    const course = this.courseRepository.create({
      ...dto,
      description: dto.description ?? null,
      class_id: dto.class_id ?? null,
      teacher_id: dto.teacher_id ?? null,
      semester: dto.semester ?? 1,
      year: dto.year ?? new Date().getUTCFullYear(),
      status: dto.status ?? 'draft',
      start_date: dto.start_date ?? null,
      end_date: dto.end_date ?? null,
    })

    return this.courseRepository.save(course)
  }

  async updateCourse(id: number, dto: UpdateCourseDto, user: UserEntity) {
    this.assertManager(user)
    const course = await this.findCourseOrFail(id)

    if (dto.title !== undefined) course.title = dto.title
    if (dto.description !== undefined) course.description = dto.description
    if (dto.subject_id !== undefined) course.subject_id = dto.subject_id
    if (dto.class_id !== undefined) course.class_id = dto.class_id
    if (dto.teacher_id !== undefined) course.teacher_id = dto.teacher_id
    if (dto.semester !== undefined) course.semester = dto.semester
    if (dto.year !== undefined) course.year = dto.year
    if (dto.status !== undefined) course.status = dto.status
    if (dto.start_date !== undefined) course.start_date = dto.start_date
    if (dto.end_date !== undefined) course.end_date = dto.end_date

    return this.courseRepository.save(course)
  }

  async removeCourse(id: number, user: UserEntity) {
    this.assertManager(user)
    const course = await this.findCourseOrFail(id)

    // Delete dependent rows explicitly so removes also work when schema
    // synchronization is disabled and ON DELETE CASCADE is not installed.
    const lessons = await this.lessonRepository.find({
      where: { course_id: id },
      select: { id: true },
    })

    if (lessons.length > 0) {
      await this.progressRepository.delete({
        lesson_id: In(lessons.map((lesson) => lesson.id)),
      })
    }

    await this.enrollmentRepository.delete({ course_id: id })
    await this.lessonRepository.delete({ course_id: id })
    await this.courseRepository.remove(course)

    return { deleted: true, id }
  }

  async listLessons(courseId: number, user: UserEntity) {
    await this.assertCourseAccess(courseId, user)

    const where: FindOptionsWhere<Lesson> = { course_id: courseId }
    if (user.role_id === RoleId.STUDENT) {
      where.is_published = true
    }

    return this.lessonRepository.find({
      where,
      order: { sort_order: 'ASC', id: 'ASC' },
    })
  }

  async createLesson(
    courseId: number,
    dto: CreateLessonDto,
    user: UserEntity,
  ) {
    this.assertManager(user)
    await this.findCourseOrFail(courseId)
    this.assertLessonContent(dto)

    const lesson = this.lessonRepository.create({
      ...dto,
      course_id: courseId,
      summary: dto.summary ?? null,
      content_url: dto.content_url ?? null,
      body: dto.body ?? null,
      duration_minutes: dto.duration_minutes ?? 0,
      sort_order: dto.sort_order ?? 0,
      is_published: dto.is_published ?? false,
    })

    return this.lessonRepository.save(lesson)
  }

  async updateLesson(id: number, dto: UpdateLessonDto, user: UserEntity) {
    this.assertManager(user)
    const lesson = await this.findLessonOrFail(id)

    this.assertLessonContent({
      type: dto.type ?? lesson.type,
      content_url:
        dto.content_url === undefined ? lesson.content_url : dto.content_url,
      body: dto.body === undefined ? lesson.body : dto.body,
    })

    if (dto.title !== undefined) lesson.title = dto.title
    if (dto.summary !== undefined) lesson.summary = dto.summary
    if (dto.type !== undefined) lesson.type = dto.type
    if (dto.content_url !== undefined) lesson.content_url = dto.content_url
    if (dto.body !== undefined) lesson.body = dto.body
    if (dto.duration_minutes !== undefined) {
      lesson.duration_minutes = dto.duration_minutes
    }
    if (dto.sort_order !== undefined) lesson.sort_order = dto.sort_order
    if (dto.is_published !== undefined) lesson.is_published = dto.is_published

    return this.lessonRepository.save(lesson)
  }

  async removeLesson(id: number, user: UserEntity) {
    this.assertManager(user)
    const lesson = await this.findLessonOrFail(id)

    await this.progressRepository.delete({ lesson_id: id })
    await this.lessonRepository.remove(lesson)

    return { deleted: true, id }
  }

  async listEnrollments(courseId: number, user: UserEntity) {
    this.assertManager(user)
    await this.findCourseOrFail(courseId)

    return this.enrollmentRepository.find({ where: { course_id: courseId } })
  }

  async enrollStudents(
    courseId: number,
    dto: EnrollStudentsDto,
    user: UserEntity,
  ) {
    this.assertManager(user)
    await this.findCourseOrFail(courseId)

    const ids = Array.from(new Set(dto.student_ids))
    const students = await this.studentRepository.find({
      where: { id: In(ids) },
    })
    const foundIds = new Set(students.map((student) => student.id))
    const missing = ids.filter((id) => !foundIds.has(id))

    if (missing.length > 0) {
      throw new BadRequestException(
        `Student ids not found: ${missing.join(', ')}`,
      )
    }

    const existing = await this.enrollmentRepository.find({
      where: { course_id: courseId, student_id: In(ids) },
    })
    const enrolledIds = new Set(existing.map((item) => item.student_id))
    const newEnrollments = ids
      .filter((id) => !enrolledIds.has(id))
      .map((id) =>
        this.enrollmentRepository.create({
          course_id: courseId,
          student_id: id,
          status: 'active',
        }),
      )

    if (newEnrollments.length > 0) {
      await this.enrollmentRepository.save(newEnrollments)
    }

    return this.enrollmentRepository.find({ where: { course_id: courseId } })
  }

  /**
   * A student may enroll themselves in any published course that is open to
   * all classes or assigned to their own class. Idempotent: re-enrolling
   * returns the existing row instead of failing.
   */
  async selfEnroll(courseId: number, user: UserEntity) {
    const studentId = this.resolveStudentId(user)
    const course = await this.findCourseOrFail(courseId)

    if (course.status !== 'published') {
      throw new BadRequestException('This course is not open for enrollment')
    }

    // A course without a class is open to every student.
    if (course.class_id !== null && course.class_id !== undefined) {
      const studentClassId = await this.findStudentClassId(studentId)
      if (
        studentClassId === null ||
        Number(studentClassId) !== Number(course.class_id)
      ) {
        throw new ForbiddenException('This course is not open to your class')
      }
    }

    const existing = await this.enrollmentRepository.findOne({
      where: { course_id: courseId, student_id: studentId },
    })
    if (existing) return existing

    const enrollment = this.enrollmentRepository.create({
      course_id: courseId,
      student_id: studentId,
      status: 'active',
    })

    return this.enrollmentRepository.save(enrollment)
  }

  async getProgress(courseId: number, user: UserEntity) {
    const studentId = this.resolveStudentId(user)
    const course = await this.findCourseOrFail(courseId)
    await this.assertCourseAccessForStudent(course, studentId)

    const lessons = await this.lessonRepository.find({
      where: { course_id: courseId, is_published: true },
      order: { sort_order: 'ASC', id: 'ASC' },
    })
    const lessonIds = lessons.map((lesson) => lesson.id)
    const progressRows =
      lessonIds.length > 0
        ? await this.progressRepository.find({
            where: { student_id: studentId, lesson_id: In(lessonIds) },
          })
        : []
    const byLesson = new Map(progressRows.map((row) => [row.lesson_id, row]))

    const items = lessons.map((lesson) => {
      const progress = byLesson.get(lesson.id)
      return {
        lessonId: lesson.id,
        title: lesson.title,
        completed: progress?.completed ?? false,
        secondsWatched: progress?.seconds_watched ?? 0,
      }
    })

    return {
      courseId,
      completedLessons: items.filter((item) => item.completed).length,
      totalLessons: lessons.length,
      lessons: items,
    }
  }

  async updateProgress(
    lessonId: number,
    user: UserEntity,
    dto: UpdateProgressDto,
  ) {
    const studentId = this.resolveStudentId(user)
    const lesson = await this.findLessonOrFail(lessonId)

    if (!lesson.is_published) {
      throw new ForbiddenException('This lesson is not available')
    }

    const course = await this.findCourseOrFail(lesson.course_id)
    await this.assertCourseAccessForStudent(course, studentId)

    let progress = await this.progressRepository.findOne({
      where: { student_id: studentId, lesson_id: lessonId },
    })

    if (!progress) {
      progress = this.progressRepository.create({
        student_id: studentId,
        lesson_id: lessonId,
        completed: false,
        seconds_watched: 0,
      })
    }

    progress.completed = dto.completed
    progress.seconds_watched = dto.seconds_watched ?? progress.seconds_watched
    progress.completed_at = dto.completed ? new Date() : null

    return this.progressRepository.save(progress)
  }
}
