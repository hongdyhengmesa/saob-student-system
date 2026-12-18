import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Attendance } from '../attendance/entities/attendance.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { StudentsService } from './students.service';
import { StudentsController } from './students.controller';
import { Student } from './entities/student.entity';


@Module({
  imports: [
    TypeOrmModule.forFeature([Student, Attendance]),
    NotificationsModule,
  ],

  controllers: [StudentsController],

  providers: [StudentsService],
})
export class StudentsModule {}