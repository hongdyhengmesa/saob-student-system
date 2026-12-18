import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common'

import { CurrentUser } from '../auth/decorators/current-user.decorator'
import {
  ASSESSMENT_MANAGER_ROLES,
  Roles,
  STUDENT_ROLES,
} from '../auth/decorators/roles.decorator'
import { UserEntity } from '../users/entities/user.entity'

import { CreateAnswerDto } from './dto/create-answer.dto'
import { CreateQuestionDto } from './dto/create-question.dto'
import { CreateReportDto } from './dto/create-report.dto'
import { FindQuestionsQueryDto } from './dto/find-questions-query.dto'
import { FindReportsQueryDto } from './dto/find-reports-query.dto'
import { ModerateContentDto } from './dto/moderate-content.dto'
import { ResolveReportDto } from './dto/resolve-report.dto'
import { VerifyAnswerDto } from './dto/verify-answer.dto'
import { QaService } from './qa.service'

/**
 * Study help hub: students ask subject questions, peers and teachers answer,
 * the asker accepts an answer, everyone can upvote, teaching staff verify
 * answers and moderate reported content.
 */
@Controller('qa')
@Roles(...STUDENT_ROLES, ...ASSESSMENT_MANAGER_ROLES)
export class QaController {
  constructor(private readonly qaService: QaService) {}

  @Get('questions')
  listQuestions(
    @CurrentUser() user: UserEntity,
    @Query() query: FindQuestionsQueryDto,
  ) {
    return this.qaService.listQuestions(user, query)
  }

  @Get('subjects')
  listSubjects(@CurrentUser() user: UserEntity) {
    return this.qaService.listSubjects(user)
  }

  @Get('notifications')
  listNotifications(@CurrentUser() user: UserEntity) {
    return this.qaService.listNotifications(user)
  }

  @Post('notifications/read')
  markNotificationsRead(@CurrentUser() user: UserEntity) {
    return this.qaService.markNotificationsRead(user)
  }

  @Get('moderation/reports')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  listReports(
    @CurrentUser() user: UserEntity,
    @Query() query: FindReportsQueryDto,
  ) {
    return this.qaService.listReports(user, query)
  }

  @Get('questions/:id')
  getQuestion(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.getQuestion(id, user)
  }

  @Post('questions')
  @Roles(...STUDENT_ROLES)
  createQuestion(
    @Body() dto: CreateQuestionDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.createQuestion(dto, user)
  }

  @Delete('questions/:id')
  @Roles(...STUDENT_ROLES)
  deleteQuestion(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.deleteQuestion(id, user)
  }

  @Post('questions/:id/answers')
  createAnswer(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateAnswerDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.createAnswer(id, dto, user)
  }

  @Post('questions/:id/vote')
  voteQuestion(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.voteQuestion(id, user)
  }

  @Post('answers/:id/vote')
  voteAnswer(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.voteAnswer(id, user)
  }

  @Post('answers/:id/accept')
  @Roles(...STUDENT_ROLES)
  acceptAnswer(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.acceptAnswer(id, user)
  }

  @Patch('answers/:id/verification')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  verifyAnswer(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VerifyAnswerDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.verifyAnswer(id, dto, user)
  }

  @Delete('answers/:id')
  deleteAnswer(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.deleteAnswer(id, user)
  }

  @Post('reports')
  createReport(
    @Body() dto: CreateReportDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.createReport(dto, user)
  }

  @Patch('moderation/reports/:id')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  resolveReport(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ResolveReportDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.resolveReport(id, dto, user)
  }

  @Patch('questions/:id/moderation')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  moderateQuestion(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ModerateContentDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.moderateQuestion(id, dto, user)
  }

  @Patch('answers/:id/moderation')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  moderateAnswer(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ModerateContentDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.qaService.moderateAnswer(id, dto, user)
  }
}
