import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { ClassEntity } from '../classes/entities/class.entity'
import { Student } from '../students/entities/student.entity'

import { StudentSpinController } from './student-spin.controller'
import { StudentSpinService } from './student-spin.service'

@Module({
  imports: [TypeOrmModule.forFeature([Student, ClassEntity])],
  controllers: [StudentSpinController],
  providers: [StudentSpinService],
})
export class StudentSpinModule {}
