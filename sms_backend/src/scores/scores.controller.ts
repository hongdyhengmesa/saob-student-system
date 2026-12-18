import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  Delete,
  ParseIntPipe,
  Req,
} from '@nestjs/common'
import type { Request } from 'express'

import { ScoresService } from './scores.service'

import { CreateScoreDto } from './dto/create.score.dto'
import { UpdateScoreDto } from './dto/update.score.dto'
import { FindScoresQueryDto } from './dto/find-scores-query.dto'
import {
  ACADEMIC_MANAGER_ROLES,
  Roles,
} from '../auth/decorators/roles.decorator'

@Controller('scores')
export class ScoresController {
  constructor(private readonly scoresService: ScoresService) {}

  // ======================
  // CREATE SCORE
  // ======================

  @Post()
  @Roles(...ACADEMIC_MANAGER_ROLES)
  create(
    @Body()
    createScoreDto: CreateScoreDto,
  ) {
    return this.scoresService.create(createScoreDto)
  }

  // ======================
  // GET ALL SCORES
  //
  // Optional filters: year, month, semester, class_name, search
  // ======================

  @Get()
  findAll(
    @Query()
    query: FindScoresQueryDto,
  ) {
    return this.scoresService.findAll(query)
  }

  // ======================
  // MY SCORES (logged-in student)
  // Declared before :id so "me" is not read as an id.
  // ======================

  @Get('me')
  findMine(
    @Req() req: Request & { user: { student_id?: number | null } },
    @Query() query: FindScoresQueryDto,
  ) {
    return this.scoresService.findMine(req.user, query)
  }

  // ======================
  // ENROLLED STUDENT ROSTER
  //
  // Students in a class with their result for one month (if any).
  // Declared before :id so "roster" is not read as an id.
  // ======================

  @Get('roster')
  roster(
    @Query()
    query: FindScoresQueryDto,
  ) {
    return this.scoresService.getRoster(query)
  }

  // ======================
  // GET ONE SCORE
  // ======================

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe)
    id: number,
  ) {
    return this.scoresService.findOne(id)
  }

  // ======================
  // UPDATE SCORE
  // ======================

  @Patch(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe)
    id: number,

    @Body()
    updateScoreDto: UpdateScoreDto,
  ) {
    return this.scoresService.update(id, updateScoreDto)
  }

  // ======================
  // DELETE SCORE
  // ======================

  @Delete(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  remove(
    @Param('id', ParseIntPipe)
    id: number,
  ) {
    return this.scoresService.remove(id)
  }
}
