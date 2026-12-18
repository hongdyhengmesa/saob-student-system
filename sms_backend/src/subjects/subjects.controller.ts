import { Body, Controller, Get, Param, Patch, Post, Delete, ParseIntPipe } from '@nestjs/common';
import { SubjectsService } from './subjects.service';
import { CreateSubjectDto } from './dto/create.subject.dto';
import { UpdateSubjectDto } from './dto/update.subject.dto';
import { BulkCreateSubjectsDto } from './dto/bulk-create-subjects.dto';
import { AssignTeacherDto } from './dto/assign-teacher.dto';
import {
  ACADEMIC_MANAGER_ROLES,
  Roles,
} from '../auth/decorators/roles.decorator';

@Controller('subjects')
export class SubjectsController {

    constructor(
        private readonly subjectsService: SubjectsService,
    ){}

    @Post()
    @Roles(...ACADEMIC_MANAGER_ROLES)
    create(
        @Body()
        createSubjectDto : CreateSubjectDto,
    ){
        return this.subjectsService.create(createSubjectDto)
    }

    @Post('bulk')
    @Roles(...ACADEMIC_MANAGER_ROLES)
    bulkCreate(
        @Body()
        bulkCreateSubjectsDto: BulkCreateSubjectsDto,
    ){
        return this.subjectsService.bulkCreate(bulkCreateSubjectsDto)
    }

    @Patch('assign-teacher')
    @Roles(...ACADEMIC_MANAGER_ROLES)
    assignTeacher(
        @Body()
        assignTeacherDto: AssignTeacherDto,
    ){
        return this.subjectsService.assignTeacher(assignTeacherDto)
    }

    @Get()
    findAll(){
        return this.subjectsService.findAll()
    }

    @Get(':id')
    findOne(
        @Param('id', ParseIntPipe)
        id: number,
    ){
        return this.subjectsService.findOne(id)
    }

    

    @Patch(':id')
    @Roles(...ACADEMIC_MANAGER_ROLES)
    update(
        @Param('id', ParseIntPipe)
        id: number,

        @Body()
        updateSubjectDto: UpdateSubjectDto,
    ){
        return this.subjectsService.update(id, updateSubjectDto)
    }

    @Delete(':id')
    @Roles(...ACADEMIC_MANAGER_ROLES)
    remove(
        @Param('id', ParseIntPipe)
        id: number,
    ){
        return this.subjectsService.remove(id)
    }

}
