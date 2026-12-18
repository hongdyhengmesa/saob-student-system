import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm'

import { Teacher }
from '../../teachers/entities/teacher.entity'

import { Subject }
from '../../subjects/entities/subject.entity'

@Entity('teacher_subjects')
@Unique('UQ_teacher_subject', ['teacher', 'subject'])
export class TeacherSubject {

  @PrimaryGeneratedColumn()
  id!: number

  @ManyToOne(
    () => Teacher,
    { onDelete: 'CASCADE' }
  )
  @JoinColumn({
    name: 'teacher_id',
  })
  teacher!: Teacher

  @ManyToOne(
    () => Subject,
    { onDelete: 'CASCADE' }
  )
  @JoinColumn({
    name: 'subject_id',
  })
  subject!: Subject

}