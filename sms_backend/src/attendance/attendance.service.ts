import { randomBytes, createHash } from 'node:crypto'
import { AttendanceQrDto, LessonDto, StudentCheckInDto } from './dto/attendance-qr.dto'
import { AttendanceQr } from './entities/attendance-qr.entity'
import {
  Injectable,
  GoneException,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common'

import {
  InjectRepository,
} from '@nestjs/typeorm'

import {
  Repository,
  Like,
  ILike,
  IsNull,
} from 'typeorm'

import { Attendance } from './entities/attendance.entity'
import { Student } from '../students/entities/student.entity'
import { ClassEntity } from '../classes/entities/class.entity'
import { SchoolSetting } from '../settings/entities/school-setting.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { TeacherSubject } from '../teacher-subjects/entities/teacher-subject.entity'
import { RoleId, UserEntity } from '../users/entities/user.entity'

import { CreateAttendanceDto } from './dto/create-attendance.dto'
import { UpdateAttendanceDto } from './dto/update-attendance.dto'
import { CheckInDto } from './dto/check-in.dto'
import { escapeLike } from '../common/like.util'

const DEFAULT_ATTENDANCE_POLICY = {
  timezone: 'Asia/Phnom_Penh',
  lateAfter: '09:00',
  attendanceOpen: '06:00',
  attendanceClose: '18:00',
}

@Injectable()
export class AttendanceService {

  constructor(

    @InjectRepository(AttendanceQr)
    private qrRepository: Repository<AttendanceQr>,

    @InjectRepository(Attendance)
    private attendanceRepository:
      Repository<Attendance>,

    @InjectRepository(Student)
    private studentRepository:
      Repository<Student>,

    @InjectRepository(ClassEntity)
    private classRepository:
      Repository<ClassEntity>,

    @InjectRepository(SchoolSetting)
    private settingsRepository:
      Repository<SchoolSetting>,

    @InjectRepository(Subject)
    private subjectRepository:
      Repository<Subject>,

    @InjectRepository(TeacherSubject)
    private teacherSubjectRepository:
      Repository<TeacherSubject>,

  ) {}

  /**
   * Public attendance policy plus the server's current date/time in the
   * configured school timezone. The landing and check-in pages use this so
   * "late" is decided by the server, not the visitor's device clock.
   */
  async getPolicy() {
    const settings = await this.settingsRepository.findOne({
      where: { id: 1 },
    })

    const timezone = settings?.timezone || DEFAULT_ATTENDANCE_POLICY.timezone
    const lateAfter = settings?.late_after || DEFAULT_ATTENDANCE_POLICY.lateAfter
    const attendanceOpen =
      settings?.attendance_open || DEFAULT_ATTENDANCE_POLICY.attendanceOpen
    const attendanceClose =
      settings?.attendance_close || DEFAULT_ATTENDANCE_POLICY.attendanceClose

    const now = this.zonedParts(new Date(), timezone)
    const currentMinutes = this.parseTimeToMinutes(now.time) ?? 0
    const openMinutes = this.parseTimeToMinutes(attendanceOpen)
    const closeMinutes = this.parseTimeToMinutes(attendanceClose)

    const isOpen =
      openMinutes === null || closeMinutes === null
        ? true
        : currentMinutes >= openMinutes && currentMinutes <= closeMinutes

    return {
      schoolName: settings?.school_name || 'EduCore School',
      timezone,
      lateAfter,
      attendanceOpen,
      attendanceClose,
      isOpen,
      serverDate: now.date,
      serverTime: now.time,
    }
  }

  // Server-side "today" in the school timezone.
  private async getTodayDate(): Promise<string> {
    const policy = await this.getPolicy()
    return policy.serverDate
  }

  // Optional ids arrive from query strings as text; normalise once so every
  // endpoint treats "1" and 1 the same and rejects nonsense values.
  private parseSubjectId(value?: number | string | null): number | undefined {
    if (value === undefined || value === null || value === '') return undefined
    const id = Number(value)
    if (!Number.isInteger(id) || id <= 0) {
      throw new BadRequestException('Invalid subjectId')
    }
    return id
  }

  private gradeToken(value?: string | number | null): string {
    return String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  }

  private gradeNumber(value?: string | number | null): string {
    return String(value ?? '').match(/\d+/)?.[0] || ''
  }

  // Subjects use values like "7A" while classes use "Grade 7A" plus a numeric
  // grade_level, so accept either an exact section match or a grade match.
  private subjectMatchesClass(
    subject: Subject,
    classroom?: { name?: string; grade_level?: string | number } | null,
  ): boolean {
    if (!classroom) return true

    const subjectToken = this.gradeToken(subject.grade_level)
    const classToken = this.gradeToken(classroom.name)
    const classGrade = this.gradeNumber(classroom.grade_level)

    return (
      (!!classToken && subjectToken === classToken) ||
      (!!classGrade && subjectToken.startsWith(classGrade))
    )
  }

  private async resolveSubject(
    subjectIdInput?: number | string | null,
    classroom?: { name?: string; grade_level?: string | number } | null,
  ): Promise<Subject | null> {
    const subjectId = this.parseSubjectId(subjectIdInput)
    if (subjectId === undefined) return null

    const subject = await this.subjectRepository.findOne({
      where: { id: subjectId },
    })

    if (!subject) {
      throw new NotFoundException(`Subject with ID ${subjectId} not found`)
    }

    if (!this.subjectMatchesClass(subject, classroom)) {
      throw new BadRequestException(
        `Subject "${subject.name}" does not belong to this class grade level`,
      )
    }

    return subject
  }

  private async resolveSubjectForStudent(
    subjectIdInput?: number | string | null,
    student?: Student | null,
  ): Promise<Subject | null> {
    const subjectId = this.parseSubjectId(subjectIdInput)
    if (subjectId === undefined) return null

    const classroom = student?.class_id
      ? await this.classRepository.findOne({
          where: { id: Number(student.class_id) },
        })
      : null

    return this.resolveSubject(subjectId, classroom)
  }

  // Used by TypeORM find options so a null subject means "no subject" rather
  // than "any subject".
  private subjectWhere(subject: Subject | null): any {
    return subject ? { id: subject.id } : IsNull()
  }

  private subjectSummary(subject?: Subject | null) {
    return subject
      ? { id: subject.id, name: subject.name, code: subject.code }
      : null
  }

  /**
   * Teachers may mark attendance only for subjects assigned to them. Admin and
   * head teacher keep unrestricted access.
   */
  private async assertCanManageAttendanceSubject(
    user: UserEntity | undefined,
    subjectId: number | undefined,
  ): Promise<void> {
    if (!user || user.role_id !== RoleId.TEACHER) return

    if (!user.teacher_id) {
      throw new ForbiddenException('No teacher profile is linked to this account')
    }

    if (subjectId === undefined) {
      throw new BadRequestException(
        'Teachers must select a subject they teach when marking attendance',
      )
    }

    const assignment = await this.teacherSubjectRepository.findOne({
      where: {
        teacher: { id: user.teacher_id },
        subject: { id: subjectId },
      },
    })

    if (!assignment) {
      throw new ForbiddenException(
        'You can only mark attendance for subjects assigned to you',
      )
    }
  }


  // When several subjects exist, keep one row per student for dashboards that
  // are not subject-specific. A better status wins (present > late > absent).
  private bestAttendanceByStudent(records: Attendance[]): Map<number, Attendance> {
    const rank: Record<string, number> = { present: 3, late: 2, absent: 1 }
    const byStudent = new Map<number, Attendance>()

    for (const record of records) {
      const studentId = Number(record.student?.id)
      if (!studentId) continue
      const current = byStudent.get(studentId)
      if (
        !current ||
        (rank[record.status] || 0) > (rank[current.status] || 0)
      ) {
        byStudent.set(studentId, record)
      }
    }

    return byStudent
  }

  /**
   * Break an instant into wall-clock parts for an IANA timezone. Using
   * Intl avoids manual UTC offsets and handles DST correctly.
   */
  private zonedParts(date: Date, timeZone: string) {
    let formatter: Intl.DateTimeFormat

    try {
      formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      })
    } catch {
      // Fall back to the default school timezone if the setting is invalid.
      formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: DEFAULT_ATTENDANCE_POLICY.timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      })
    }

    const parts = formatter.formatToParts(date)
    const value = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((part) => part.type === type)?.value || ''

    const year = value('year')
    const month = value('month')
    const day = value('day')
    // Some engines report midnight as 24 with hourCycle h23.
    const hour = value('hour') === '24' ? '00' : value('hour')
    const minute = value('minute')
    const second = value('second')

    return {
      date: `${year}-${month}-${day}`,
      time: `${hour}:${minute}:${second}`,
    }
  }

  // Create attendance record
  async create(
    createAttendanceDto: CreateAttendanceDto,
    user?: UserEntity,
  ) {

    const student =
      await this.studentRepository.findOne({
        where: {
          id: createAttendanceDto.studentId,
        },
      })

    if (!student) {
      throw new NotFoundException(
        'Student not found',
      )
    }

    await this.assertCanManageAttendanceSubject(
      user,
      this.parseSubjectId(createAttendanceDto.subjectId),
    )

    const subject = await this.resolveSubjectForStudent(
      createAttendanceDto.subjectId,
      student,
    )

    // One record per student + date + subject.
    const existingAttendance = await this.attendanceRepository.findOne({
      where: {
        student: { id: createAttendanceDto.studentId },
        date: createAttendanceDto.date,
        subject: this.subjectWhere(subject),
      },
    })

    if (existingAttendance) {
      throw new ConflictException(
        'Attendance already marked for this student on this date and subject',
      )
    }

    const attendance =
      this.attendanceRepository.create({

        date: createAttendanceDto.date,
        status: createAttendanceDto.status,
        checkInTime: this.normalizeCheckInTime(createAttendanceDto.checkInTime),
        student,
        subject,

      })

    return this.attendanceRepository.save(
      attendance,
    )

  }

  // Get all attendance records
  async findAll() {

    return this.attendanceRepository.find({

      relations: {
        student: true,
        subject: true,
      },
      order: {
        date: 'DESC',
      },

    })

  }

  // Get attendance by ID
  async findOne(id: number) {

    const attendance = await this.attendanceRepository.findOne({

      where: { id },

      relations: {
        student: true,
        subject: true,
      },

    })

    if (!attendance) {
      throw new NotFoundException(
        `Attendance record with ID ${id} not found`,
      )
    }

    return attendance

  }

  // Get attendance by student ID
  async findByStudent(studentId: number) {

    return this.attendanceRepository.find({

      where: {
        student: { id: studentId },
      },
      relations: {
        student: true,
        subject: true,
      },
      order: {
        date: 'DESC',
      },

    })

  }

  // Get attendance by class_id (grade), optionally for one subject
  async findByClass(classId: number, date?: string, subjectId?: number | string) {

    const query = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.student', 'student')
      .leftJoinAndSelect('attendance.subject', 'subject')
      .where('student.class_id = :classId', { classId })

    if (date) {
      query.andWhere('attendance.date = :date', { date })
    }

    const parsedSubjectId = this.parseSubjectId(subjectId)
    if (parsedSubjectId !== undefined) {
      query.andWhere('attendance.subjectId = :subjectId', { subjectId: parsedSubjectId })
    }

    return query.orderBy('student.first_name', 'ASC').getMany()

  }

  // Get today's attendance for a class
  async getTodayAttendanceByClass(classId: number, subjectId?: number | string) {

    const today = await this.getTodayDate()
    return this.findByClass(classId, today, subjectId)

  }

  // Search students with their attendance (by class_id)
  async searchAttendance(
    classId?: number,
    query?: string,
    date?: string,
    subjectId?: number | string,
  ) {

    const queryBuilder = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.student', 'student')
      .leftJoinAndSelect('attendance.subject', 'subject')
      .where('student.class_id = :classId', { classId })

    if (date) {
      queryBuilder.andWhere('attendance.date = :date', { date })
    }

    const parsedSubjectId = this.parseSubjectId(subjectId)
    if (parsedSubjectId !== undefined) {
      queryBuilder.andWhere('attendance.subjectId = :subjectId', { subjectId: parsedSubjectId })
    }

    if (query) {
      queryBuilder.andWhere(
        `(student.first_name LIKE :query ESCAPE '\\' OR student.last_name LIKE :query ESCAPE '\\' OR student.student_code LIKE :query ESCAPE '\\')`,
        { query: `%${escapeLike(query)}%` }
      )
    }

    return queryBuilder.orderBy('student.first_name', 'ASC').getMany()

  }

  // Update attendance status
  async updateAttendance(id: number, updateDto: UpdateAttendanceDto, user?: UserEntity) {

    const attendance = await this.findOne(id)

    const existingSubjectId = (attendance as any).subject?.id ?? (attendance as any).subjectId
    await this.assertCanManageAttendanceSubject(
      user,
      this.parseSubjectId(existingSubjectId),
    )

    if (updateDto.status) {
      attendance.status = updateDto.status
    }

    if (updateDto.checkInTime !== undefined) {
      attendance.checkInTime = this.normalizeCheckInTime(updateDto.checkInTime)
    }

    if (updateDto.date) {
      attendance.date = updateDto.date
    }

    if (updateDto.subjectId !== undefined) {
      await this.assertCanManageAttendanceSubject(
        user,
        this.parseSubjectId(updateDto.subjectId),
      )
      const subject = await this.resolveSubjectForStudent(
        updateDto.subjectId,
        attendance.student,
      )
      attendance.subject = subject as Subject
    }

    return this.attendanceRepository.save(attendance)

  }

  // Mark attendance for a student (create or update) for one subject
  async markAttendance(
    studentId: number,
    status: string,
    checkInTime?: string,
    date?: string,
    subjectId?: number | string,
    user?: UserEntity,
  ) {

    const student = await this.studentRepository.findOne({
      where: { id: studentId },
    })

    if (!student) {
      throw new NotFoundException('Student not found')
    }

    await this.assertCanManageAttendanceSubject(user, this.parseSubjectId(subjectId))

    const subject = await this.resolveSubjectForStudent(subjectId, student)

    const policy = await this.getPolicy()
    const attendanceDate = date || policy.serverDate
    const suppliedTime = this.normalizeCheckInTime(checkInTime)

    // Resolve status and time together so a marked student never ends up with
    // a blank check-in cell. An explicit time is authoritative; "auto" derives
    // present/late from it, and other statuses keep the staff decision.
    let resolvedStatus = status
    let resolvedCheckInTime: string | null

    if (status === 'absent') {
      resolvedCheckInTime = null
    } else if (status === 'auto') {
      resolvedCheckInTime =
        suppliedTime || this.serverCheckInTime(attendanceDate, policy)
      resolvedStatus = this.isLate(resolvedCheckInTime, policy.lateAfter)
        ? 'late'
        : 'present'
    } else {
      resolvedCheckInTime =
        suppliedTime || this.serverCheckInTime(attendanceDate, policy)
    }

    let attendance = await this.attendanceRepository.findOne({
      where: {
        student: { id: studentId },
        date: attendanceDate,
        subject: this.subjectWhere(subject),
      },
      relations: {
        student: true,
        subject: true,
      },
    })

    if (attendance) {
      attendance.status = resolvedStatus
      // Assign even when null so marking absent clears an old check-in time.
      attendance.checkInTime = resolvedCheckInTime
      return this.attendanceRepository.save(attendance)
    }

    attendance = this.attendanceRepository.create({
      date: attendanceDate,
      status: resolvedStatus,
      checkInTime: resolvedCheckInTime,
      student,
      subject,
    })

    return this.attendanceRepository.save(attendance)

  }

  async issueQr({ classId, subjectId }: LessonDto, user: UserEntity) {
    await this.assertCanManageAttendanceSubject(user, subjectId)
    const classroom = await this.classRepository.findOne({ where: { id: classId } })
    if (!classroom) throw new NotFoundException('Class not found')
    await this.resolveSubject(subjectId, classroom)

    const token = randomBytes(24).toString('base64url')
    const expiresAt = new Date(Date.now() + 60_000)
    await this.qrRepository.upsert({
      issuerId: user.id,
      classId,
      subjectId,
      digest: createHash('sha256').update(token).digest('hex'),
      expiresAt,
    }, ['issuerId', 'classId', 'subjectId'])
    return { token, expiresAt, serverTime: new Date() }
  }

  private async requireLiveQr({ token, classId, subjectId }: AttendanceQrDto) {
    const row = await this.qrRepository.findOneBy({
      classId,
      subjectId,
      digest: createHash('sha256').update(token).digest('hex'),
    })
    if (!row || row.expiresAt.getTime() <= Date.now()) {
      throw new GoneException('QR code expired or replaced. Scan the latest class QR code.')
    }
    return row.expiresAt
  }

  async verifyQr(payload: AttendanceQrDto) {
    const expiresAt = await this.requireLiveQr(payload)
    const info = await this.getCheckInClassInfo(payload.classId, payload.subjectId)
    return { ...info, expiresAt, serverTime: new Date() }
  }

  async studentCheckIn(payload: StudentCheckInDto) {
    await this.requireLiveQr(payload)
    const { classId, subjectId, studentCode } = payload
    return this.checkIn({ classId, subjectId, studentCode })
  }

  async staffCheckIn(payload: CheckInDto, user: UserEntity) {
    await this.assertCanManageAttendanceSubject(user, payload.subjectId)
    return this.checkIn(payload)
  }

  // Shared attendance rules run after QR verification or staff authorization.
  async checkIn(payload: CheckInDto) {
    const studentCode = payload.studentCode?.trim()

    if (!studentCode) {
      throw new BadRequestException('Student code is required')
    }

    const student = await this.studentRepository.findOne({
      where: { student_code: ILike(escapeLike(studentCode)) },
    })

    if (!student) {
      throw new NotFoundException(
        `No student found for code "${studentCode}"`,
      )
    }

    if (student.status && student.status.toLowerCase() === 'inactive') {
      throw new BadRequestException(
        'This student is inactive and cannot check in',
      )
    }

    const classId =
      payload.classId === undefined || payload.classId === null
        ? undefined
        : Number(payload.classId)

    let classroom: ClassEntity | null = null

    if (classId !== undefined) {
      classroom = await this.classRepository.findOne({
        where: { id: classId },
      })

      if (!classroom) {
        throw new NotFoundException(`Class with ID ${classId} not found`)
      }

      if (Number(student.class_id) !== classId) {
        throw new BadRequestException(
          `${student.first_name} ${student.last_name} does not belong to ${classroom.name}`,
        )
      }
    }

    if (!classroom && student.class_id) {
      classroom = await this.classRepository.findOne({
        where: { id: Number(student.class_id) },
      })
    }

    const subject = await this.resolveSubject(payload.subjectId, classroom)

    const policy = await this.getPolicy()
    const attendanceDate = payload.date || policy.serverDate
    // Never trust a client-supplied time for the late calculation. When staff
    // deliberately check someone in for another date, treat them as arriving
    // at the configured opening time instead of the current wall clock.
    const isToday = attendanceDate === policy.serverDate
    const checkInTime = this.serverCheckInTime(attendanceDate, policy)
    const status = this.isLate(checkInTime, policy.lateAfter)
      ? 'late'
      : 'present'

    let attendance = await this.attendanceRepository.findOne({
      where: {
        student: { id: student.id },
        date: attendanceDate,
        subject: this.subjectWhere(subject),
      },
      relations: { student: true, subject: true },
    })

    const alreadyCheckedIn =
      !!attendance &&
      (attendance.status === 'present' || attendance.status === 'late')

    if (alreadyCheckedIn) {
      return {
        alreadyCheckedIn: true,
        status: attendance!.status,
        student: this.studentSummary(student),
        attendance: this.attendanceSummary(attendance!),
        subject: this.subjectSummary(subject),
        class: classroom
          ? {
              id: classroom.id,
              name: classroom.name,
              room: classroom.room,
            }
          : null,
        policy,
      }
    }

    // Enforce the configured check-in window for live, same-day check-ins.
    // Retroactive entry for another date is staff work and stays allowed.
    // Already-checked-in students keep their idempotent response above.
    if (isToday && !policy.isOpen) {
      throw new BadRequestException(
        `Check-in is closed outside ${policy.attendanceOpen} – ${policy.attendanceClose}`,
      )
    }

    if (attendance) {
      attendance.status = status
      attendance.checkInTime = checkInTime
    } else {
      attendance = this.attendanceRepository.create({
        date: attendanceDate,
        status,
        checkInTime,
        student,
        subject,
      })
    }

    const saved = await this.attendanceRepository.save(attendance)

    return {
      alreadyCheckedIn: false,
      status: saved.status,
      student: this.studentSummary(student),
      attendance: this.attendanceSummary(saved),
      subject: this.subjectSummary(subject),
      class: classroom
        ? {
            id: classroom.id,
            name: classroom.name,
            room: classroom.room,
          }
        : null,
      policy,
    }
  }

  // Public class info used by the QR check-in page.
  async getCheckInClassInfo(classId: number, subjectId?: number | string) {
    const classroom = await this.classRepository.findOne({
      where: { id: classId },
    })

    if (!classroom) {
      throw new NotFoundException(`Class with ID ${classId} not found`)
    }

    const subject = await this.resolveSubject(subjectId, classroom)
    const studentCount = await this.studentRepository.count({
      where: { class_id: classroom.id },
    })

    return {
      id: classroom.id,
      name: classroom.name,
      grade_level: classroom.grade_level,
      teacher: classroom.teacher,
      room: classroom.room,
      capacity: classroom.capacity,
      status: classroom.status,
      studentCount,
      subject: this.subjectSummary(subject),
    }
  }

  private parseTimeToMinutes(value: string): number | null {
    if (!value) {
      return null
    }

    const text = value.trim()
    const meridiemMatch = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)?$/i)

    if (!meridiemMatch) {
      // HH:MM:SS without AM/PM
      const plain = text.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/)
      if (!plain) {
        return null
      }
      return parseInt(plain[1], 10) * 60 + parseInt(plain[2], 10)
    }

    let hours = parseInt(meridiemMatch[1], 10)
    const minutes = parseInt(meridiemMatch[2], 10)
    const meridiem = meridiemMatch[4]?.toLowerCase()

    if (meridiem === 'pm' && hours < 12) {
      hours += 12
    }
    if (meridiem === 'am' && hours === 12) {
      hours = 0
    }

    return hours * 60 + minutes
  }

  private isLate(checkInTime: string, lateAfter?: string): boolean {
    const minutes = this.parseTimeToMinutes(checkInTime)
    const threshold =
      this.parseTimeToMinutes(lateAfter || '') ??
      this.parseTimeToMinutes(DEFAULT_ATTENDANCE_POLICY.lateAfter) ??
      540

    return minutes === null ? false : minutes > threshold
  }

  /**
   * Normalise a client-supplied check-in time to 24h HH:MM:SS. A blank value
   * means "no explicit time", so the server clock is used instead.
   */
  private normalizeCheckInTime(value?: string | null): string | null {
    if (value === undefined || value === null || value === '') return null

    const text = String(value).trim()
    const plain = text.match(/^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/)
    if (plain) {
      return `${plain[1]}:${plain[2]}:${plain[3] || '00'}`
    }

    const meridiem = text.match(
      /^(1[0-2]|[1-9]):([0-5]\d)(?::([0-5]\d))?\s*([ap]m)$/i,
    )
    if (meridiem) {
      let hours = parseInt(meridiem[1], 10)
      const suffix = meridiem[4].toLowerCase()
      if (suffix === 'pm' && hours < 12) hours += 12
      if (suffix === 'am' && hours === 12) hours = 0
      return `${String(hours).padStart(2, '0')}:${meridiem[2]}:${
        meridiem[3] || '00'
      }`
    }

    throw new BadRequestException('checkInTime must use HH:MM or HH:MM:SS')
  }

  /**
   * Time written when staff do not supply one. Today uses the real server
   * clock; another date is retroactive entry, so use the opening time.
   */
  private serverCheckInTime(
    date: string,
    policy: {
      serverDate: string
      serverTime: string
      attendanceOpen: string
    },
  ): string {
    const time =
      date === policy.serverDate
        ? policy.serverTime
        : policy.attendanceOpen || DEFAULT_ATTENDANCE_POLICY.attendanceOpen

    try {
      return this.normalizeCheckInTime(time) || time
    } catch {
      // A malformed setting should not block marking; keep the raw value.
      return time
    }
  }

  private studentSummary(student: Student) {
    return {
      id: student.id,
      studentCode: student.student_code,
      firstName: student.first_name,
      lastName: student.last_name,
      fullName: `${student.first_name} ${student.last_name}`.trim(),
      classId: student.class_id,
    }
  }

  private attendanceSummary(attendance: Attendance) {
    return {
      id: attendance.id,
      date: attendance.date,
      status: attendance.status,
      checkInTime: attendance.checkInTime,
      subject: this.subjectSummary(attendance.subject),
    }
  }

  // Bulk mark attendance for entire class and subject
  async bulkMarkAttendance(
    classId: number,
    status: string,
    checkInTime?: string,
    date?: string,
    subjectId?: number | string,
    user?: UserEntity,
  ) {

    await this.assertCanManageAttendanceSubject(user, this.parseSubjectId(subjectId))

    const classroom = await this.classRepository.findOne({
      where: { id: classId },
    })
    const subject = await this.resolveSubject(subjectId, classroom)

    const policy = await this.getPolicy()
    const attendanceDate = date || policy.serverDate
    const suppliedTime = this.normalizeCheckInTime(checkInTime)

    // Resolve once so every student gets the same status and check-in time.
    let resolvedStatus = status
    let resolvedCheckInTime: string | null

    if (status === 'absent') {
      resolvedCheckInTime = null
    } else {
      resolvedCheckInTime =
        suppliedTime || this.serverCheckInTime(attendanceDate, policy)
      if (status === 'auto') {
        resolvedStatus = this.isLate(resolvedCheckInTime, policy.lateAfter)
          ? 'late'
          : 'present'
      }
    }

    // Get all students in the class
    const students = await this.studentRepository.find({
      where: { class_id: classId },
    })

    if (students.length === 0) {
      throw new NotFoundException(`No students found in class ID ${classId}`)
    }

    let updatedCount = 0
    let createdCount = 0

    for (const student of students) {
      let attendance = await this.attendanceRepository.findOne({
        where: {
          student: { id: student.id },
          date: attendanceDate,
          subject: this.subjectWhere(subject),
        },
      })

      if (attendance) {
        attendance.status = resolvedStatus
        attendance.checkInTime = resolvedCheckInTime
        await this.attendanceRepository.save(attendance)
        updatedCount++
      } else {
        attendance = this.attendanceRepository.create({
          date: attendanceDate,
          status: resolvedStatus,
          checkInTime: resolvedCheckInTime,
          student,
          subject,
        })
        await this.attendanceRepository.save(attendance)
        createdCount++
      }
    }

    return {
      message: `Bulk attendance marked for class ID ${classId}${subject ? ` / ${subject.name}` : ''}`,
      created: createdCount,
      updated: updatedCount,
      total: students.length,
      subject: this.subjectSummary(subject),
    }

  }

  // Reset attendance for a class on a specific date, optionally one subject
  async resetClassAttendance(
    classId: number,
    date?: string,
    subjectId?: number | string,
    user?: UserEntity,
  ) {

    const subjectIdValue = this.parseSubjectId(subjectId)
    await this.assertCanManageAttendanceSubject(user, subjectIdValue)

    const resetDate = date || (await this.getPolicy()).serverDate

    const query = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoin('attendance.student', 'student')
      .where('student.class_id = :classId', { classId })
      .andWhere('attendance.date = :date', { date: resetDate })

    if (subjectIdValue !== undefined) {
      query.andWhere('attendance.subjectId = :subjectId', { subjectId: subjectIdValue })
    }

    const attendance = await query.getMany()

    if (attendance.length === 0) {
      return {
        message: `No attendance records found for class ID ${classId} on ${resetDate}`,
        count: 0,
        subject: null,
      }
    }

    for (const record of attendance) {
      record.status = 'absent'
      record.checkInTime = null
      await this.attendanceRepository.save(record)
    }

    const subject = subjectIdValue !== undefined
      ? await this.subjectRepository.findOne({ where: { id: subjectIdValue } })
      : null

    return {
      message: `Reset ${attendance.length} attendance records for class ID ${classId} on ${resetDate}`,
      count: attendance.length,
      subject: this.subjectSummary(subject),
    }

  }

  // Get attendance statistics for a class on a specific date and subject
  async getClassStats(
    classId: number,
    date?: string,
    subjectId?: number | string,
  ) {

    const attendanceDate = date || (await this.getPolicy()).serverDate
    const subjectIdValue = this.parseSubjectId(subjectId)

    const allStudents = await this.studentRepository.find({
      where: { class_id: classId },
    })

    const query = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.student', 'student')
      .leftJoinAndSelect('attendance.subject', 'subject')
      .where('student.class_id = :classId', { classId })
      .andWhere('attendance.date = :date', { date: attendanceDate })

    if (subjectIdValue !== undefined) {
      query.andWhere('attendance.subjectId = :subjectId', { subjectId: subjectIdValue })
    }

    const attendanceRecords = await query.getMany()
    // Without a subject filter, collapse multiple subject rows per student.
    const effectiveRecords = subjectIdValue === undefined
      ? [...this.bestAttendanceByStudent(attendanceRecords).values()]
      : attendanceRecords

    const total = allStudents.length
    const present = effectiveRecords.filter(a => a.status === 'present').length
    const late = effectiveRecords.filter(a => a.status === 'late').length
    const absent = total - (present + late)
    const attendanceRate = total > 0 ? ((present + late) / total * 100).toFixed(1) : 0

    const byStudent = this.bestAttendanceByStudent(attendanceRecords)
    const studentsWithAttendance = allStudents.map(student => {
      const attendance = byStudent.get(student.id)
      return {
        id: student.id,
        student_code: student.student_code,
        first_name: student.first_name,
        last_name: student.last_name,
        full_name: `${student.first_name} ${student.last_name}`,
        gender: student.gender,
        status: attendance ? attendance.status : 'absent',
        checkInTime: attendance ? attendance.checkInTime : null,
        attendanceId: attendance ? attendance.id : null,
        subject: this.subjectSummary(attendance?.subject),
      }
    })

    const subject = subjectIdValue !== undefined
      ? await this.subjectRepository.findOne({ where: { id: subjectIdValue } })
      : null

    return {
      classId,
      date: attendanceDate,
      total,
      present,
      late,
      absent,
      attendanceRate,
      subject: this.subjectSummary(subject),
      students: studentsWithAttendance,
    }

  }

  // Get global statistics for a date (all classes), optionally one subject
  async getGlobalStats(date?: string, subjectId?: number | string) {

    const statsDate = date || (await this.getPolicy()).serverDate
    const subjectIdValue = this.parseSubjectId(subjectId)
    const parsedDate = statsDate

    const query = this.attendanceRepository
      .createQueryBuilder('attendance')
      .leftJoinAndSelect('attendance.student', 'student')
      .where('attendance.date = :date', { date: parsedDate })

    if (subjectIdValue !== undefined) {
      query.andWhere('attendance.subjectId = :subjectId', { subjectId: subjectIdValue })
    }

    const allAttendance = await query.getMany()
    const effectiveRecords = [...this.bestAttendanceByStudent(allAttendance).values()]

    const totalStudents = await this.studentRepository.count()
    const present = effectiveRecords.filter(a => a.status === 'present').length
    const late = effectiveRecords.filter(a => a.status === 'late').length
    const absent = totalStudents - (present + late)

    // Get stats by class
    const classStats = await this.studentRepository
      .createQueryBuilder('student')
      .select('student.class_id', 'classId')
      .addSelect('COUNT(student.id)', 'total')
      .groupBy('student.class_id')
      .getRawMany()

    for (const stat of classStats) {
      const classAttendance = effectiveRecords.filter(
        a => Number(a.student?.class_id) === Number(stat.classId),
      )
      stat.present = classAttendance.filter(a => a.status === 'present').length
      stat.late = classAttendance.filter(a => a.status === 'late').length
      stat.absent = Number(stat.total) - (stat.present + stat.late)
      stat.attendanceRate = Number(stat.total) > 0
        ? ((stat.present + stat.late) / Number(stat.total) * 100).toFixed(1)
        : 0
    }

    return {
      date: statsDate,
      total: totalStudents,
      present,
      late,
      absent,
      attendanceRate: totalStudents > 0 
        ? ((present + late) / totalStudents * 100).toFixed(1) 
        : 0,
      byClass: classStats,
      subject: subjectIdValue !== undefined
        ? this.subjectSummary(
            await this.subjectRepository.findOne({ where: { id: subjectIdValue } }),
          )
        : null,
    }

  }

  // Delete attendance record
  async remove(id: number, user?: UserEntity) {

    const attendance = await this.findOne(id)

    const subjectId = (attendance as any).subject?.id ?? (attendance as any).subjectId
    await this.assertCanManageAttendanceSubject(user, this.parseSubjectId(subjectId))

    const result = await this.attendanceRepository.delete(id)

    if (result.affected === 0) {
      throw new NotFoundException(
        `Attendance record with ID ${id} not found`,
      )
    }

    return {
      message: `Attendance record for ${attendance.student.first_name} ${attendance.student.last_name} deleted successfully`,
    }

  }

  // Delete all attendance records for a date
  async removeByDate(date: string) {

    const result = await this.attendanceRepository.delete({
      date,
    })

    return {
      message: `Deleted ${result.affected} attendance records for ${date}`,
      count: result.affected,
    }

  }

  // Get attendance history for a student
  async getStudentAttendanceHistory(studentId: number, limit: number = 30) {

    return this.attendanceRepository.find({
      where: {
        student: { id: studentId },
      },
      relations: {
        student: true,
        subject: true,
      },
      order: {
        date: 'DESC',
      },
      take: limit,
    })

  }

}