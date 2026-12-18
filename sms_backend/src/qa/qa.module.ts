import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { Course } from '../elearning/entities/course.entity'
import { Lesson } from '../elearning/entities/lesson.entity'
import { NotificationsModule } from '../notifications/notifications.module'
import { Student } from '../students/entities/student.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { UserEntity } from '../users/entities/user.entity'

import { QaAnswer } from './entities/qa-answer.entity'
import { QaNotification } from './entities/qa-notification.entity'
import { QaQuestion } from './entities/qa-question.entity'
import { QaReport } from './entities/qa-report.entity'
import { QaVote } from './entities/qa-vote.entity'
import { QaController } from './qa.controller'
import { QaService } from './qa.service'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      QaQuestion,
      QaAnswer,
      QaVote,
      QaReport,
      QaNotification,
      Student,
      Subject,
      Course,
      Lesson,
      UserEntity,
    ]),
    NotificationsModule,
  ],
  controllers: [QaController],
  providers: [QaService],
})
export class QaModule {}
