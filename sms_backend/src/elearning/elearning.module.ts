import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'

import { ClassEntity } from '../classes/entities/class.entity'
import { Student } from '../students/entities/student.entity'
import { Subject } from '../subjects/entities/subject.entity'
import { Teacher } from '../teachers/entities/teacher.entity'
import { TeacherSubject } from '../teacher-subjects/entities/teacher-subject.entity'

import { AssessmentsController } from './assessments.controller'
import { AssessmentsService } from './assessments.service'
import {
  ElearningController,
  LessonsController,
} from './elearning.controller'
import { ElearningService } from './elearning.service'
import { MediaController, MediaStreamController } from './media.controller'
import { MediaService } from './media.service'
import { QuestionsController } from './questions.controller'
import { QuestionsService } from './questions.service'
import { Assessment } from './entities/assessment.entity'
import { AssessmentAssignment } from './entities/assessment-assignment.entity'
import { AssessmentStudentAssignment } from './entities/assessment-student-assignment.entity'
import { AssessmentQuestion } from './entities/assessment-question.entity'
import { AssessmentAttempt } from './entities/assessment-attempt.entity'
import { AttemptAnswer } from './entities/attempt-answer.entity'
import { Course } from './entities/course.entity'
import { Enrollment } from './entities/enrollment.entity'
import { Lesson } from './entities/lesson.entity'
import { LessonMedia } from './entities/lesson-media.entity'
import { LessonProgress } from './entities/lesson-progress.entity'
import { Question } from './entities/question.entity'
import { QuestionOption } from './entities/question-option.entity'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Course,
      Lesson,
      LessonMedia,
      Enrollment,
      LessonProgress,
      Subject,
      ClassEntity,
      Teacher,
      TeacherSubject,
      Student,
      Question,
      QuestionOption,
      Assessment,
      AssessmentAssignment,
      AssessmentStudentAssignment,
      AssessmentQuestion,
      AssessmentAttempt,
      AttemptAnswer,
    ]),
  ],
  controllers: [
    ElearningController,
    LessonsController,
    QuestionsController,
    AssessmentsController,
    MediaController,
    MediaStreamController,
  ],
  providers: [ElearningService, QuestionsService, AssessmentsService, MediaService],
  exports: [ElearningService],
})
export class ElearningModule {}
