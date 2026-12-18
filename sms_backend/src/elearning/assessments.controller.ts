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
} from '@nestjs/common';

import { CurrentUser } from '../auth/decorators/current-user.decorator';
import {
  ASSESSMENT_MANAGER_ROLES,
  Roles,
  STUDENT_ROLES,
} from '../auth/decorators/roles.decorator';
import { UserEntity } from '../users/entities/user.entity';

import { AssessmentsService } from './assessments.service';
import { AssignAssessmentDto } from './dto/assign-assessment.dto';
import { AttachQuestionsDto } from './dto/attach-questions.dto';
import { CreateAssessmentDto } from './dto/create-assessment.dto';
import { GradeAnswerDto } from './dto/grade-answer.dto';
import { SaveAnswersDto } from './dto/save-answers.dto';
import { UpdateAssessmentDto } from './dto/update-assessment.dto';

/** Course-scoped reads and resource-scoped writes share the assessment service. */
@Controller()
export class AssessmentsController {
  constructor(private readonly assessmentsService: AssessmentsService) {}

  @Post('assessments')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  create(@Body() dto: CreateAssessmentDto, @CurrentUser() user: UserEntity) {
    return this.assessmentsService.create(dto, user);
  }

  @Get('courses/:id/assessments')
  listForCourse(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.list(id, user);
  }

  @Get('assessments-overview')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  getOverview(@CurrentUser() user: UserEntity) {
    return this.assessmentsService.getOverview(user);
  }

  @Get('assessments/:id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.findOne(id, user);
  }

  @Get('assessments/:id/assignments')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  listAssignments(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.listAssignments(id, user);
  }

  @Put('assessments/:id/assignments')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  setAssignments(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AssignAssessmentDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.setAssignments(id, dto, user);
  }

  @Patch('assessments/:id')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAssessmentDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.update(id, dto, user);
  }

  @Delete('assessments/:id')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.remove(id, user);
  }

  @Post('assessments/:id/questions')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  attachQuestions(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AttachQuestionsDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.attachQuestions(id, dto, user);
  }

  @Delete('assessments/:id/questions/:questionId')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  detachQuestion(
    @Param('id', ParseIntPipe) id: number,
    @Param('questionId', ParseIntPipe) questionId: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.detachQuestion(id, questionId, user);
  }

  @Post('assessments/:id/attempts')
  @Roles(...STUDENT_ROLES)
  startAttempt(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.startAttempt(id, user);
  }

  @Get('assessments/:id/attempts')
  listAttempts(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.listAttempts(id, user);
  }

  @Get('attempts/:id')
  getAttempt(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.getAttempt(id, user);
  }

  @Put('attempts/:id/submission')
  @Roles(...STUDENT_ROLES)
  saveSubmissionFile(
    @Param('id', ParseIntPipe) id: number,
    @Body()
    dto: {
      submission_file_url?: string | null;
      submission_file_name?: string | null;
    },
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.saveSubmissionFile(id, dto, user);
  }

  @Put('attempts/:id/answers')
  @Roles(...STUDENT_ROLES)
  saveAnswers(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SaveAnswersDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.saveAnswers(id, dto, user);
  }

  @Post('attempts/:id/submit')
  @Roles(...STUDENT_ROLES)
  submitAttempt(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.submitAttempt(id, user);
  }

  @Post('attempts/:id/finalize')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  finalizeAttempt(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.finalizeAttempt(id, user);
  }

  @Patch('attempts/:id/answers/:questionId/grade')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  gradeAnswer(
    @Param('id', ParseIntPipe) id: number,
    @Param('questionId', ParseIntPipe) questionId: number,
    @Body() dto: GradeAnswerDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.assessmentsService.gradeAnswer(id, questionId, dto, user);
  }
}
