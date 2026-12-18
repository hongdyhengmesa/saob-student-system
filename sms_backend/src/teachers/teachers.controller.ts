import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common'

import { TeachersService } from './teachers.service'
import { CreateTeacherDto } from './dto/create.teacher.dto'
import { UpdateTeacherDto } from './dto/update-teacher.dto'
import { FindTeachersQueryDto } from './dto/find-teachers-query.dto'
import {
  ACADEMIC_MANAGER_ROLES,
  Roles,
} from '../auth/decorators/roles.decorator'

@Controller('teachers')
export class TeachersController {
  constructor(private readonly teachersService: TeachersService) {}

  @Get()
  findAll(@Query() query: FindTeachersQueryDto) {
    return this.teachersService.findAll(query)
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.teachersService.findOne(id)
  }

  @Post()
  @Roles(...ACADEMIC_MANAGER_ROLES)
  create(@Body() createTeacherDto: CreateTeacherDto) {
    return this.teachersService.create(createTeacherDto)
  }

  @Put(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTeacherDto: UpdateTeacherDto,
  ) {
    return this.teachersService.update(id, updateTeacherDto)
  }

  @Delete(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.teachersService.remove(id)
  }
}
