import { AttendanceQr } from './entities/attendance-qr.entity'
import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AttendanceController } from './attendance.controller'
import { AttendanceService } from './attendance.service'
import { Attendance } from './entities/attendance.entity'
import { Student } from '../students/entities/student.entity'
import { ClassEntity } from '../classes/entities/class.entity'
import { SchoolSetting } from '../settings/entities/school-setting.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { TeacherSubject } from '../teacher-subjects/entities/teacher-subject.entity'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Attendance,
      AttendanceQr,
      Student,
      ClassEntity,
      SchoolSetting,
      Subject,
      TeacherSubject,
    ]),
  ],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}