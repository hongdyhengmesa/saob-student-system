import { Controller, Get, Post, Body, Patch, Param, Delete, ParseIntPipe } from '@nestjs/common';
import { ClassesService } from './classes.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import {
  ACADEMIC_MANAGER_ROLES,
  Roles,
} from '../auth/decorators/roles.decorator';

@Controller('classes')
export class ClassesController {
  
  constructor(
    private readonly classesServie: ClassesService
  ){}

  @Post()
  @Roles(...ACADEMIC_MANAGER_ROLES)
  create(
    @Body()
    createClassDto : CreateClassDto
  ){
    return this.classesServie.create(createClassDto)
  }

  @Get()
  findAll(){
    return this.classesServie.findAll()
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe)
    id: number,
  ){
    return this.classesServie.findOne(id)
  }

  @Patch(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  update(
    @Param('id', ParseIntPipe)
    id: number,

    @Body()
    updateClassDto: UpdateClassDto
  ){
    return this.classesServie.update(id, updateClassDto)
  }

  @Delete(':id')
  @Roles(...ACADEMIC_MANAGER_ROLES)
  remove(
    @Param('id', ParseIntPipe)
    id: number,
  ){
    return this.classesServie.remove(id)
  }

}
