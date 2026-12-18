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

import {
  ASSESSMENT_MANAGER_ROLES,
  Roles,
} from '../auth/decorators/roles.decorator'
import { CurrentUser } from '../auth/decorators/current-user.decorator'
import { UserEntity } from '../users/entities/user.entity'

import { CreateQuestionDto } from './dto/create-question.dto'
import { UpdateQuestionDto } from './dto/update-question.dto'
import { QuestionsService } from './questions.service'

@Controller('questions')
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Post()
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  create(@Body() dto: CreateQuestionDto, @CurrentUser() user: UserEntity) {
    return this.questionsService.create(dto, user)
  }

  @Get()
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  list(
    @Query('courseId', ParseIntPipe) courseId: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.questionsService.list(courseId, user)
  }

  @Get(':id')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.questionsService.findOne(id, user)
  }

  @Patch(':id')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateQuestionDto,
    @CurrentUser() user: UserEntity,
  ) {
    return this.questionsService.update(id, dto, user)
  }

  @Delete(':id')
  @Roles(...ASSESSMENT_MANAGER_ROLES)
  remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: UserEntity,
  ) {
    return this.questionsService.remove(id, user)
  }
}
