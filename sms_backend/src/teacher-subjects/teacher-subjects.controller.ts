import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
} from '@nestjs/common';

import { TeacherSubjectsService } from './teacher-subjects.service';
import { CreateTeacherSubjectDto } from './dto/create-teacher-subject.dto';
import { UpdateTeacherSubjectDto } from './dto/update-teacher-subject.dto';
import {
  ACADEMIC_MANAGER_ROLES,
  Roles,
} from '../auth/decorators/roles.decorator';

@Controller('teacher-subjects')
export class TeacherSubjectsController {
  constructor(private readonly teacherSubjectsService: TeacherSubjectsService) {}

  @Post()
  @Roles(...ACADEMIC_MANAGER_ROLES)
  create(@Body() createTeacherSubjectDto: CreateTeacherSubjectDto) {
    return this.teacherSubjectsService.create(createTeacherSubjectDto);
  }

  @Get()
  findAll() {
    return this.teacherSubjectsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.teacherSubjectsService.findOne(id);
  }

  @Patch(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateTeacherSubjectDto: UpdateTeacherSubjectDto,
  ) {
    return this.teacherSubjectsService.update(id, updateTeacherSubjectDto);
  }

  @Delete(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.teacherSubjectsService.remove(id);
  }
}
