import {
  Injectable,
  NotFoundException,
} from '@nestjs/common'

import { InjectRepository }
from '@nestjs/typeorm'

import { Repository }
from 'typeorm'

import { ClassEntity }
from './entities/class.entity'

import { CreateClassDto }
from './dto/create-class.dto'

import { UpdateClassDto }
from './dto/update-class.dto'

@Injectable()
export class ClassesService {

  constructor(

    @InjectRepository(ClassEntity)
    private readonly classRepository:
      Repository<ClassEntity>,

  ) {}

  async create(
    createClassDto: CreateClassDto,
  ) {

    const newClass =
      this.classRepository.create(
        createClassDto
      )

    return await this.classRepository.save(
      newClass
    )

  }

  async findAll() {

    return await this.classRepository.find({

      order: {
        id: 'DESC',
      },

    })

  }

  async findOne(id: number) {

    const classItem =
      await this.classRepository.findOne({

        where: { id },

      })

    if (!classItem) {

      throw new NotFoundException(
        'Class not found'
      )

    }

    return classItem

  }

  async update(
    id: number,
    updateClassDto: UpdateClassDto,
  ) {

    const classItem =
      await this.findOne(id)

    Object.assign(
      classItem,
      updateClassDto
    )

    return await this.classRepository.save(
      classItem
    )

  }

  async remove(id: number) {

    const classItem =
      await this.findOne(id)

    return await this.classRepository.remove(
      classItem
    )

  }

}