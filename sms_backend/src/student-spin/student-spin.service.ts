import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { randomInt } from 'node:crypto'
import { Repository } from 'typeorm'

import { ClassEntity } from '../classes/entities/class.entity'
import { Student } from '../students/entities/student.entity'

import { FindSpinStudentsDto } from './dto/find-spin-students.dto'
import { SpinPickDto } from './dto/spin-pick.dto'

export interface SpinStudentView {
  id: number
  student_code: string
  first_name: string
  last_name: string
  full_name: string
  class_id: number
  class_name: string
}

export interface SpinClassView {
  id: number
  name: string
  grade_level: string
  student_count: number
}

/**
 * Classroom helper for teachers: pick a random student from a class when
 * asking questions. Nothing is stored — a spin is a one-off classroom action.
 */
@Injectable()
export class StudentSpinService {
  constructor(
    @InjectRepository(Student)
    private readonly studentRepository: Repository<Student>,
    @InjectRepository(ClassEntity)
    private readonly classRepository: Repository<ClassEntity>,
  ) {}

  /** Classes with the number of active students available to spin. */
  async listClasses(): Promise<SpinClassView[]> {
    const [classes, counts] = await Promise.all([
      this.classRepository.find({
        select: { id: true, name: true, grade_level: true },
        order: { grade_level: 'ASC', name: 'ASC' },
      }),
      this.studentRepository
        .createQueryBuilder('student')
        .select('student.class_id', 'class_id')
        .addSelect('COUNT(student.id)', 'student_count')
        .where('LOWER(student.status) = :status', { status: 'active' })
        .groupBy('student.class_id')
        .getRawMany<{ class_id: number; student_count: string }>(),
    ])

    const countByClass = new Map<number, number>(
      counts.map((row) => [Number(row.class_id), Number(row.student_count)]),
    )

    return classes.map((klass) => ({
      id: klass.id,
      name: klass.name,
      grade_level: klass.grade_level,
      student_count: countByClass.get(Number(klass.id)) ?? 0,
    }))
  }

  /** The exact pool shown on the wheel for a class. */
  async listStudents(query: FindSpinStudentsDto): Promise<SpinStudentView[]> {
    const klass = await this.assertClass(query.class_id)
    const students = await this.findEligibleStudents(query.class_id)

    return students.map((student) => this.toView(student, klass.name))
  }

  /** Pick one student from the class with an unbiased random draw. */
  async pick(dto: SpinPickDto): Promise<{
    student: SpinStudentView
    pool_size: number
  }> {
    const klass = await this.assertClass(dto.class_id)
    let students = await this.findEligibleStudents(dto.class_id)

    if (dto.exclude_id !== undefined && students.length > 1) {
      students = students.filter(
        (student) => Number(student.id) !== Number(dto.exclude_id),
      )
    }

    if (students.length === 0) {
      throw new NotFoundException(
        'No active students are available in this class',
      )
    }

    const student = students[randomInt(students.length)]

    return {
      student: this.toView(student, klass.name),
      pool_size: students.length,
    }
  }

  private async assertClass(classId: number): Promise<ClassEntity> {
    const klass = await this.classRepository.findOne({
      where: { id: classId },
      select: { id: true, name: true, grade_level: true },
    })

    if (!klass) {
      throw new NotFoundException(`Class ${classId} was not found`)
    }

    return klass
  }

  private findEligibleStudents(classId: number): Promise<Student[]> {
    return this.studentRepository
      .createQueryBuilder('student')
      .select([
        'student.id',
        'student.student_code',
        'student.first_name',
        'student.last_name',
        'student.class_id',
      ])
      .where('student.class_id = :classId', { classId })
      .andWhere('LOWER(student.status) = :status', { status: 'active' })
      .orderBy('student.student_code', 'ASC')
      .addOrderBy('student.id', 'ASC')
      .getMany()
  }

  private toView(student: Student, className: string): SpinStudentView {
    return {
      id: student.id,
      student_code: student.student_code,
      first_name: student.first_name,
      last_name: student.last_name,
      full_name: [student.first_name, student.last_name]
        .filter(Boolean)
        .join(' '),
      class_id: student.class_id,
      class_name: className,
    }
  }
}
