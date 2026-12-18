import { Test, TestingModule } from '@nestjs/testing'
import { BadRequestException } from '@nestjs/common'
import { getRepositoryToken } from '@nestjs/typeorm'

import { AttendanceService } from './attendance.service'
import { Attendance } from './entities/attendance.entity'
import { Student } from '../students/entities/student.entity'
import { ClassEntity } from '../classes/entities/class.entity'
import { SchoolSetting } from '../settings/entities/school-setting.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { TeacherSubject } from '../teacher-subjects/entities/teacher-subject.entity'

const student = {
  id: 7,
  first_name: 'Dara',
  last_name: 'Kim',
  student_code: 'STU2024007',
  class_id: 3,
  status: 'active',
}

const settings = {
  id: 1,
  school_name: 'Test School',
  timezone: 'Asia/Phnom_Penh',
  late_after: '09:00',
  attendance_open: '06:00',
  attendance_close: '18:00',
}

describe('AttendanceService check-in time', () => {
  let service: AttendanceService
  let attendanceRepository: any

  beforeEach(async () => {
    attendanceRepository = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (data) => ({ id: 1, ...data })),
    }

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttendanceService,
        { provide: getRepositoryToken(Attendance), useValue: attendanceRepository },
        {
          provide: getRepositoryToken(Student),
          useValue: { findOne: jest.fn().mockResolvedValue(student) },
        },
        {
          provide: getRepositoryToken(ClassEntity),
          useValue: {
            findOne: jest.fn().mockResolvedValue({
              id: 3,
              name: 'Grade 7A',
              grade_level: '7',
              room: 'A',
            }),
          },
        },
        {
          provide: getRepositoryToken(SchoolSetting),
          useValue: { findOne: jest.fn().mockResolvedValue(settings) },
        },
        {
          provide: getRepositoryToken(Subject),
          useValue: { findOne: jest.fn().mockResolvedValue(null) },
        },
        {
          provide: getRepositoryToken(TeacherSubject),
          useValue: { findOne: jest.fn().mockResolvedValue(null) },
        },
      ],
    }).compile()

    service = module.get<AttendanceService>(AttendanceService)
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  const setNow = (iso: string) => jest.useFakeTimers().setSystemTime(new Date(iso))

  it('captures the server time when staff mark present without a time', async () => {
    setNow('2026-11-26T02:00:00Z') // 09:00 Asia/Phnom_Penh

    await service.markAttendance(7, 'present', undefined, '2026-11-26')

    expect(attendanceRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'present', checkInTime: '09:00:00' }),
    )
  })

  it('normalises an explicit 12-hour time before storing it', async () => {
    setNow('2026-11-26T02:00:00Z')

    await service.markAttendance(7, 'late', '3:45 PM', '2026-11-26')

    expect(attendanceRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'late', checkInTime: '15:45:00' }),
    )
  })

  it('derives present/late from an explicit time for auto marking', async () => {
    setNow('2026-11-26T02:00:00Z')

    await service.markAttendance(7, 'auto', '09:30', '2026-11-26')

    expect(attendanceRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'late', checkInTime: '09:30:00' }),
    )
  })

  it('uses the opening time for retroactive entries', async () => {
    setNow('2026-11-26T02:00:00Z')

    await service.markAttendance(7, 'present', undefined, '2026-11-20')

    expect(attendanceRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'present', checkInTime: '06:00:00' }),
    )
  })

  it('clears the check-in time when a student is marked absent', async () => {
    const existing = {
      id: 1,
      date: '2026-11-26',
      status: 'present',
      checkInTime: '08:15:00',
      student,
      subject: null,
    }
    attendanceRepository.findOne.mockResolvedValue(existing)
    setNow('2026-11-26T02:00:00Z')

    await service.markAttendance(7, 'absent', undefined, '2026-11-26')

    expect(existing.status).toBe('absent')
    expect(existing.checkInTime).toBeNull()
    expect(attendanceRepository.save).toHaveBeenCalledWith(existing)
  })

  it('stamps the server time on a QR check-in inside the window', async () => {
    setNow('2026-11-26T02:15:00Z') // 09:15 Asia/Phnom_Penh

    const result = await service.checkIn({ studentCode: 'STU2024007' })

    expect(result.alreadyCheckedIn).toBe(false)
    expect(result.status).toBe('late')
    expect(result.attendance.checkInTime).toBe('09:15:00')
  })

  it('rejects a QR check-in outside the configured window', async () => {
    setNow('2026-11-26T11:30:00Z') // 18:30 Asia/Phnom_Penh

    await expect(
      service.checkIn({ studentCode: 'STU2024007' }),
    ).rejects.toThrow(BadRequestException)
  })

  it('allows retroactive QR entry for a different date', async () => {
    setNow('2026-11-26T11:30:00Z') // outside today's window

    const result = await service.checkIn({
      studentCode: 'STU2024007',
      date: '2026-11-20',
    })

    expect(result.attendance.checkInTime).toBe('06:00:00')
  })

  it('keeps the idempotent response for an existing check-in outside the window', async () => {
    attendanceRepository.findOne.mockResolvedValue({
      id: 1,
      date: '2026-11-26',
      status: 'present',
      checkInTime: '08:00:00',
      student,
      subject: null,
    })
    setNow('2026-11-26T11:30:00Z')

    const result = await service.checkIn({ studentCode: 'STU2024007' })

    expect(result.alreadyCheckedIn).toBe(true)
    expect(result.attendance.checkInTime).toBe('08:00:00')
  })
})
