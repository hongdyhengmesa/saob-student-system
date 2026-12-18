import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common'

import { CurrentUser } from '../auth/decorators/current-user.decorator'
import {
  ACADEMIC_MANAGER_ROLES,
  Roles,
  STUDENT_ROLES,
} from '../auth/decorators/roles.decorator'
import { UserEntity } from '../users/entities/user.entity'

import { CreateCourseDto } from './dto/create-course.dto'
import { CreateLessonDto } from './dto/create-lesson.dto'
import { EnrollStudentsDto } from './dto/enroll-students.dto'
import { FindCoursesQueryDto } from './dto/find-courses-query.dto'
import { UpdateCourseDto } from './dto/update-course.dto'
import { UpdateLessonDto } from './dto/update-lesson.dto'
import { UpdateProgressDto } from './dto/update-progress.dto'
import { ElearningService } from './elearning.service'

@Controller('courses')
export class ElearningController {
  constructor(private readonly elearningService: ElearningService) {}

  @Get()
  findAll(
    @CurrentUser() user: UserEntity,
    @Query() query: FindCoursesQueryDto,
  ) {
    return this.elearningService.listCourses(user, query)
  }

  /** Static route must stay above `:id` so "me" is not parsed as an id. */
  @Get('me')
  me(@CurrentUser() user: UserEntity) {
    return this.elearningService.listMyCourses(user)
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.elearningService.getCourse(id, user)
  }

  @Post()
  @Roles(...ACADEMIC_MANAGER_ROLES)
  create(
    @CurrentUser() user: UserEntity,
    @Body() dto: CreateCourseDto,
  ) {
    return this.elearningService.createCourse(dto, user)
  }

  @Patch(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
    @Body() dto: UpdateCourseDto,
  ) {
    return this.elearningService.updateCourse(id, dto, user)
  }

  @Delete(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.elearningService.removeCourse(id, user)
  }

  @Get(':id/lessons')
  listLessons(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.elearningService.listLessons(id, user)
  }

  @Post(':id/lessons')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  createLesson(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
    @Body() dto: CreateLessonDto,
  ) {
    return this.elearningService.createLesson(id, dto, user)
  }

  @Get(':id/enrollments')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  listEnrollments(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.elearningService.listEnrollments(id, user)
  }

  @Post(':id/enrollments')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  enrollStudents(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
    @Body() dto: EnrollStudentsDto,
  ) {
    return this.elearningService.enrollStudents(id, dto, user)
  }

  /** Students may self-enroll in published courses for their own class. */
  @Post(':id/enroll')
  @Roles(...STUDENT_ROLES)
  selfEnroll(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.elearningService.selfEnroll(id, user)
  }

  @Get(':id/progress')
  @Roles(...STUDENT_ROLES)
  progress(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.elearningService.getProgress(id, user)
  }
}

/**
 * The contract puts lesson edits and progress under `/lessons`, not under the
 * `/courses` prefix, so they live in a second controller in this module.
 */
@Controller('lessons')
export class LessonsController {
  constructor(private readonly elearningService: ElearningService) {}

  @Patch(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
    @Body() dto: UpdateLessonDto,
  ) {
    return this.elearningService.updateLesson(id, dto, user)
  }

  @Delete(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.elearningService.removeLesson(id, user)
  }

  @Put(':id/progress')
  @Roles(...STUDENT_ROLES)
  updateProgress(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
    @Body() dto: UpdateProgressDto,
  ) {
    return this.elearningService.updateProgress(id, user, dto)
  }
}
