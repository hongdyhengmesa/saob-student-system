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
  Req,
} from '@nestjs/common'

import { StudentsService } from './students.service'
import { CreateStudentDto } from './dto/create-student.dto'
import { UpdateStudentDto } from './dto/update-student.dto'
import { FindStudentsQueryDto } from './dto/find-students-query.dto'
import {
  ACADEMIC_MANAGER_ROLES,
  Roles,
} from '../auth/decorators/roles.decorator'

@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  findAll(@Query() query: FindStudentsQueryDto) {
    return this.studentsService.findAll(query)
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.studentsService.findOne(id)
  }

  @Post()
  @Roles(...ACADEMIC_MANAGER_ROLES)
  create(@Body() createStudentDto: CreateStudentDto, @Req() req: any) {
    return this.studentsService.create(createStudentDto, req.user.id)
  }

  @Put(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateStudentDto: UpdateStudentDto,
  ) {
    return this.studentsService.update(id, updateStudentDto)
  }

  @Delete(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.studentsService.remove(id)
  }
}
